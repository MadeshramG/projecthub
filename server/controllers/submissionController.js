const mongoose = require('mongoose');
const crypto = require('crypto');
const Submission = require('../models/Submission');
const Project = require('../models/Project');
const ProjectWorkspace = require('../models/ProjectWorkspace');
const CompletionCertificate = require('../models/CompletionCertificate');
const User = require('../models/User');
const OrganizationProfile = require('../models/OrganizationProfile');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { findWorkspaceWithAccess } = require('../services/workspaceService');
const { persistMultipleFiles } = require('../services/storageService');
const { createNotification, notifyMany } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const { syncStudentGamification } = require('../services/gamificationService');

exports.createSubmission = asyncHandler(async (req, res) => {
  const { projectId, summary, githubRepoUrl, liveUrl, documentationUrl, completionNotes } =
    req.body;

  const { workspace } = await findWorkspaceWithAccess(projectId, req.user);

  const screenshotFiles = req.files?.screenshots || [];
  const docFiles = req.files?.supportingFiles || [];

  const [screenshots, supportingFiles] = await Promise.all([
    persistMultipleFiles(screenshotFiles, 'submissions/screenshots'),
    persistMultipleFiles(docFiles, 'submissions/files'),
  ]);

  const teamMemberIds = workspace.members.map((m) => m.user._id);
  if (!teamMemberIds.some((id) => id.equals(req.user._id))) {
    teamMemberIds.push(req.user._id);
  }

  const submission = await Submission.create({
    project: workspace.project._id,
    workspace: workspace._id,
    submittedBy: req.user._id,
    teamMembers: teamMemberIds,
    summary,
    githubRepoUrl,
    liveUrl: liveUrl || '',
    documentationUrl: documentationUrl || '',
    screenshots,
    supportingFiles,
    completionNotes: completionNotes || '',
    status: 'SUBMITTED',
  });

  workspace.status = 'Under Review';
  await workspace.save();

  await createNotification({
    recipient: workspace.owner._id,
    sender: req.user._id,
    type: 'MILESTONE_UPDATE',
    title: 'Final Project Submission Received',
    message: `${req.user.name} submitted final completed work for "${workspace.project.title}".`,
    link: `/workspace/${workspace.project._id}`,
    relatedEntity: { model: 'Submission', id: submission._id },
    sendTransactionalEmail: true,
  });

  await logActivity({
    actor: req.user._id,
    action: 'PROJECT_SUBMITTED',
    entityType: 'Submission',
    entityId: submission._id,
    metadata: { projectId: workspace.project._id },
    req,
  });

  return sendSuccess(res, 201, 'Project work submitted for review', { submission });
});

exports.getProjectSubmissions = asyncHandler(async (req, res) => {
  const { workspace } = await findWorkspaceWithAccess(req.params.projectId, req.user);
  const submissions = await Submission.find({ workspace: workspace._id })
    .populate('submittedBy', 'name email')
    .populate('reviewedBy', 'name')
    .sort({ createdAt: -1 });

  return sendSuccess(res, 200, 'Submissions retrieved', { submissions });
});

exports.reviewSubmission = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { decision, ownerFeedback } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid submission identifier.');
  }

  const submission = await Submission.findById(id);
  if (!submission) {
    throw new ApiError(404, 'Submission not found.');
  }

  const project = await Project.findById(submission.project);
  if (!project) {
    throw new ApiError(404, 'Associated project not found.');
  }

  if (!project.owner.equals(req.user._id) && req.user.role !== 'ADMIN') {
    throw new ApiError(403, 'Only the project owner or administrator can review submissions.');
  }

  submission.status = decision;
  submission.ownerFeedback = ownerFeedback || '';
  submission.reviewedBy = req.user._id;
  submission.reviewedAt = new Date();
  await submission.save();

  if (decision === 'APPROVED') {
    project.status = 'COMPLETED';
    await project.save();
    await ProjectWorkspace.findByIdAndUpdate(submission.workspace, {
      status: 'Completed',
      progressPercentage: 100,
    });

    // Auto-issue verifiable CompletionCertificates for all team members
    const orgProfile =
      project.ownerRole === 'ORGANIZATION'
        ? await OrganizationProfile.findOne({ user: project.owner }).select('organizationName')
        : null;
    const ownerUser = await User.findById(project.owner).select('name');
    const issuerName = orgProfile?.organizationName || ownerUser?.name || 'ProjectHub Partner';

    const recipients = submission.teamMembers?.length
      ? submission.teamMembers
      : [submission.submittedBy];
    const studentUsers = await User.find({ _id: { $in: recipients } }).select('name');
    const nameMap = new Map(studentUsers.map((u) => [u._id.toString(), u.name]));

    for (const memberId of recipients) {
      const existingCert = await CompletionCertificate.findOne({
        student: memberId,
        project: project._id,
      });
      if (!existingCert) {
        const randomCode = `PH-${new Date().getFullYear()}-${crypto
          .randomBytes(3)
          .toString('hex')
          .toUpperCase()}`;
        await CompletionCertificate.create({
          certificateCode: randomCode,
          student: memberId,
          project: project._id,
          submission: submission._id,
          issuedBy: req.user._id,
          studentName: nameMap.get(memberId.toString()) || 'Student Builder',
          projectTitle: project.title,
          issuerName,
          skillsUsed: project.requiredSkills || [],
          issuedAt: new Date(),
        });
      }
      await syncStudentGamification(memberId);
    }

    await notifyMany(submission.teamMembers, {
      sender: req.user._id,
      type: 'SUBMISSION_APPROVED',
      title: 'Project Submission Approved!',
      message: `Your submission for "${project.title}" has been approved and a verifiable completion certificate has been added to your portfolio.`,
      link: `/workspace/${project._id}`,
      relatedEntity: { model: 'Submission', id: submission._id },
    });
  } else {
    await ProjectWorkspace.findByIdAndUpdate(submission.workspace, {
      status: 'In Progress',
    });

    await notifyMany(submission.teamMembers, {
      sender: req.user._id,
      type: 'REVISION_REQUESTED',
      title: 'Modifications Requested',
      message: `Modifications were requested on "${project.title}".${
        ownerFeedback ? ` Feedback: ${ownerFeedback}` : ''
      }`,
      link: `/workspace/${project._id}`,
      relatedEntity: { model: 'Submission', id: submission._id },
    });
  }

  await logActivity({
    actor: req.user._id,
    action: `SUBMISSION_${decision}`,
    entityType: 'Submission',
    entityId: submission._id,
    req,
  });

  return sendSuccess(res, 200, `Submission marked as ${decision}`, { submission });
});
