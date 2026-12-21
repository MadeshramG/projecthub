const mongoose = require('mongoose');
const Milestone = require('../models/Milestone');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const {
  findWorkspaceWithAccess,
  recalculateWorkspaceProgress,
} = require('../services/workspaceService');
const { persistMultipleFiles } = require('../services/storageService');
const { notifyMany, createNotification } = require('../services/notificationService');
const { syncStudentGamification } = require('../services/gamificationService');

exports.createMilestone = asyncHandler(async (req, res) => {
  const { workspaceId, title, description, startDate, dueDate, assignedMembers } = req.body;
  const { workspace } = await findWorkspaceWithAccess(workspaceId, req.user, true);

  const milestone = await Milestone.create({
    workspace: workspace._id,
    project: workspace.project._id,
    title,
    description: description || '',
    startDate: startDate || new Date(),
    dueDate,
    assignedMembers: (assignedMembers || []).filter((id) => mongoose.Types.ObjectId.isValid(id)),
    createdBy: req.user._id,
  });

  const progress = await recalculateWorkspaceProgress(workspace._id);

  const memberIds = workspace.members.map((m) => m.user._id);
  await notifyMany(memberIds, {
    sender: req.user._id,
    type: 'MILESTONE_UPDATE',
    title: 'New Project Milestone',
    message: `Milestone "${milestone.title}" has been created for "${workspace.project.title}".`,
    link: `/workspace/${workspace.project._id}`,
    relatedEntity: { model: 'Milestone', id: milestone._id },
  });

  return sendSuccess(res, 201, 'Milestone created successfully', {
    milestone,
    progressPercentage: progress,
  });
});

exports.updateMilestone = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid milestone identifier.');
  }

  const milestone = await Milestone.findById(id);
  if (!milestone) {
    throw new ApiError(404, 'Milestone not found.');
  }

  const { workspace } = await findWorkspaceWithAccess(milestone.workspace, req.user, true);

  const fields = ['title', 'description', 'startDate', 'dueDate', 'assignedMembers'];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      milestone[field] = req.body[field];
    }
  }
  await milestone.save();
  const progress = await recalculateWorkspaceProgress(workspace._id);

  return sendSuccess(res, 200, 'Milestone updated', { milestone, progressPercentage: progress });
});

exports.deleteMilestone = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid milestone identifier.');
  }

  const milestone = await Milestone.findById(id);
  if (!milestone) {
    throw new ApiError(404, 'Milestone not found.');
  }

  const { workspace } = await findWorkspaceWithAccess(milestone.workspace, req.user, true);
  await Milestone.deleteOne({ _id: milestone._id });

  const progress = await recalculateWorkspaceProgress(workspace._id);
  return sendSuccess(res, 200, 'Milestone deleted', { progressPercentage: progress });
});

exports.submitMilestoneWork = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid milestone identifier.');
  }

  const milestone = await Milestone.findById(id);
  if (!milestone) {
    throw new ApiError(404, 'Milestone not found.');
  }

  const { workspace } = await findWorkspaceWithAccess(milestone.workspace, req.user);

  const attachments = req.files?.length
    ? await persistMultipleFiles(req.files, 'milestones')
    : [];

  milestone.submissionNotes = req.body.submissionNotes || milestone.submissionNotes;
  if (attachments.length > 0) {
    milestone.submissionAttachments.push(...attachments);
  }
  milestone.status = 'SUBMITTED';
  milestone.submittedBy = req.user._id;
  milestone.submittedAt = new Date();
  await milestone.save();

  await createNotification({
    recipient: workspace.owner._id,
    sender: req.user._id,
    type: 'MILESTONE_UPDATE',
    title: 'Milestone Work Submitted',
    message: `${req.user.name} submitted work for milestone "${milestone.title}".`,
    link: `/workspace/${workspace.project._id}`,
    relatedEntity: { model: 'Milestone', id: milestone._id },
  });

  return sendSuccess(res, 200, 'Milestone work submitted for review', { milestone });
});

exports.reviewMilestone = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { decision, reviewFeedback } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid milestone identifier.');
  }

  const milestone = await Milestone.findById(id);
  if (!milestone) {
    throw new ApiError(404, 'Milestone not found.');
  }

  const { workspace, isOwner, isAdmin } = await findWorkspaceWithAccess(
    milestone.workspace,
    req.user
  );
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'Only the project owner or admin can review milestone submissions.');
  }

  milestone.status = decision;
  milestone.reviewFeedback = reviewFeedback || '';
  milestone.reviewedBy = req.user._id;
  milestone.reviewedAt = new Date();
  await milestone.save();

  const progress = await recalculateWorkspaceProgress(workspace._id);

  if (milestone.submittedBy) {
    if (decision === 'APPROVED') {
      await syncStudentGamification(milestone.submittedBy);
    }
    await createNotification({
      recipient: milestone.submittedBy,
      sender: req.user._id,
      type: 'MILESTONE_UPDATE',
      title: `Milestone ${decision === 'APPROVED' ? 'Approved' : 'Needs Revision'}`,
      message: `Milestone "${milestone.title}" was marked as ${decision}.${
        reviewFeedback ? ` Feedback: ${reviewFeedback}` : ''
      }`,
      link: `/workspace/${workspace.project._id}`,
      relatedEntity: { model: 'Milestone', id: milestone._id },
    });
  }

  return sendSuccess(res, 200, `Milestone marked as ${decision}`, {
    milestone,
    progressPercentage: progress,
  });
});
