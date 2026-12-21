const ProjectWorkspace = require('../models/ProjectWorkspace');
const Milestone = require('../models/Milestone');
const Task = require('../models/Task');
const Submission = require('../models/Submission');
const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { findWorkspaceWithAccess } = require('../services/workspaceService');
const { persistUploadedFile } = require('../services/storageService');

exports.getMyWorkspaces = asyncHandler(async (req, res) => {
  const workspaces = await ProjectWorkspace.find({
    $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
  })
    .populate('project', 'title category projectType status applicationDeadline banner')
    .populate('owner', 'name role')
    .populate('members.user', 'name email')
    .sort({ updatedAt: -1 });

  return sendSuccess(res, 200, 'Workspaces retrieved', { workspaces });
});

exports.getWorkspaceDetail = asyncHandler(async (req, res) => {
  const { workspace, isOwner, isAdmin, memberEntry } = await findWorkspaceWithAccess(
    req.params.id,
    req.user
  );

  const [milestones, tasks, submissions] = await Promise.all([
    Milestone.find({ workspace: workspace._id })
      .populate('assignedMembers', 'name email')
      .populate('createdBy', 'name')
      .sort({ dueDate: 1 }),
    Task.find({ workspace: workspace._id })
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 }),
    Submission.find({ workspace: workspace._id })
      .populate('submittedBy', 'name email')
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 }),
  ]);

  await workspace.populate('updates.author', 'name role');

  const taskMetrics = {
    byStatus: [
      { status: 'To Do', count: tasks.filter((t) => t.status === 'To Do').length },
      { status: 'In Progress', count: tasks.filter((t) => t.status === 'In Progress').length },
      { status: 'Completed', count: tasks.filter((t) => t.status === 'Completed').length },
    ],
    byPriority: [
      { priority: 'Low', count: tasks.filter((t) => t.priority === 'Low').length },
      { priority: 'Medium', count: tasks.filter((t) => t.priority === 'Medium').length },
      { priority: 'High', count: tasks.filter((t) => t.priority === 'High').length },
      { priority: 'Critical', count: tasks.filter((t) => t.priority === 'Critical').length },
    ],
  };

  const now = new Date();
  const overdueTasksCount = tasks.filter(
    (t) => t.status !== 'Completed' && t.deadline && new Date(t.deadline) < now
  ).length;
  const overdueMilestonesCount = milestones.filter(
    (m) => m.status !== 'APPROVED' && m.dueDate && new Date(m.dueDate) < now
  ).length;

  let healthStatus = 'On Track';
  if (overdueMilestonesCount > 0 || overdueTasksCount >= 3) {
    healthStatus = 'Delayed';
  } else if (overdueTasksCount > 0) {
    healthStatus = 'At Risk';
  }

  const health = {
    status: healthStatus,
    overdueTasksCount,
    overdueMilestonesCount,
    completedTasksCount: tasks.filter((t) => t.status === 'Completed').length,
    totalTasksCount: tasks.length,
    approvedMilestonesCount: milestones.filter((m) => m.status === 'APPROVED').length,
    totalMilestonesCount: milestones.length,
  };

  const activityFeed = [
    ...(workspace.updates || []).map((u) => ({
      id: `upd-${u._id}`,
      type: 'UPDATE',
      actor: u.author?.name || 'Member',
      summary: `Posted update: "${u.content.slice(0, 80)}"`,
      timestamp: u.createdAt,
    })),
    ...tasks.map((t) => ({
      id: `task-${t._id}`,
      type: 'TASK',
      actor: t.createdBy?.name || 'Member',
      summary: `Task "${t.title}" (${t.status})`,
      timestamp: t.updatedAt || t.createdAt,
    })),
    ...milestones.map((m) => ({
      id: `ms-${m._id}`,
      type: 'MILESTONE',
      actor: m.createdBy?.name || 'Owner',
      summary: `Milestone "${m.title}" (${m.status})`,
      timestamp: m.updatedAt || m.createdAt,
    })),
    ...submissions.map((s) => ({
      id: `sub-${s._id}`,
      type: 'SUBMISSION',
      actor: s.submittedBy?.name || 'Student',
      summary: `Final submission (${s.status})`,
      timestamp: s.updatedAt || s.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 20);

  return sendSuccess(res, 200, 'Workspace details retrieved', {
    workspace,
    milestones,
    tasks,
    submissions,
    taskMetrics,
    health,
    activityFeed,
    permissions: {
      isOwner,
      isAdmin,
      isLeader: memberEntry?.role === 'Team Leader',
      canManageMilestones: isOwner || isAdmin || memberEntry?.role === 'Team Leader',
    },
  });
});

exports.updateWorkspace = asyncHandler(async (req, res) => {
  const { workspace } = await findWorkspaceWithAccess(req.params.id, req.user, true);
  const { status, githubRepoUrl } = req.body;

  if (status !== undefined) workspace.status = status;
  if (githubRepoUrl !== undefined) {
    workspace.githubRepoUrl = githubRepoUrl;
    await Project.findByIdAndUpdate(workspace.project._id, { githubRepoUrl });
  }

  await workspace.save();
  return sendSuccess(res, 200, 'Workspace updated successfully', { workspace });
});

exports.addWorkspaceUpdate = asyncHandler(async (req, res) => {
  const { workspace } = await findWorkspaceWithAccess(req.params.id, req.user);
  workspace.updates.unshift({
    author: req.user._id,
    content: req.body.content,
    createdAt: new Date(),
  });
  await workspace.save();
  await workspace.populate('updates.author', 'name role');

  return sendSuccess(res, 201, 'Project update posted', { updates: workspace.updates });
});

exports.uploadWorkspaceAttachment = asyncHandler(async (req, res) => {
  const { workspace } = await findWorkspaceWithAccess(req.params.id, req.user);
  if (!req.file) {
    throw new ApiError(400, 'Please select a file to upload.');
  }

  const uploaded = await persistUploadedFile(req.file, 'workspace');
  workspace.attachments.unshift({
    name: uploaded.name,
    url: uploaded.url,
    publicId: uploaded.publicId,
    storageType: uploaded.storageType,
    fileType: uploaded.fileType,
    size: uploaded.size,
    uploadedBy: req.user._id,
    uploadedAt: new Date(),
  });
  await workspace.save();

  return sendSuccess(res, 201, 'File attached to workspace', {
    attachments: workspace.attachments,
  });
});
