const mongoose = require('mongoose');
const { z } = require('zod');
const DiscussionMessage = require('../models/DiscussionMessage');
const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { findWorkspaceWithAccess } = require('../services/workspaceService');
const { createNotification } = require('../services/notificationService');

const messageBodySchema = z.object({
  content: z.string().trim().min(1, 'Message cannot be empty').max(2000),
  parentMessageId: z.string().optional().nullable(),
});

exports.getProjectQA = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    throw new ApiError(400, 'Invalid project identifier.');
  }

  const project = await Project.findById(projectId).select('owner visibility status');
  if (!project || project.status === 'REMOVED') {
    throw new ApiError(404, 'Project not found.');
  }

  const isOwnerOrAdmin =
    req.user && (req.user._id.equals(project.owner) || req.user.role === 'ADMIN');
  if ((project.visibility === 'HIDDEN' || project.status === 'DRAFT') && !isOwnerOrAdmin) {
    throw new ApiError(403, 'Access denied.');
  }

  const messages = await DiscussionMessage.find({
    project: project._id,
    scope: 'PUBLIC_QA',
  })
    .populate('author', 'name role')
    .sort({ isPinned: -1, createdAt: 1 });

  return sendSuccess(res, 200, 'Project Q&A retrieved', { messages });
});

exports.postProjectQA = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    throw new ApiError(400, 'Invalid project identifier.');
  }

  const { content, parentMessageId } = messageBodySchema.parse(req.body);
  const project = await Project.findById(projectId);
  if (!project || project.status === 'REMOVED') {
    throw new ApiError(404, 'Project not found.');
  }

  let parentDoc = null;
  if (parentMessageId) {
    if (!mongoose.Types.ObjectId.isValid(parentMessageId)) {
      throw new ApiError(400, 'Invalid parent message identifier.');
    }
    parentDoc = await DiscussionMessage.findOne({
      _id: parentMessageId,
      project: project._id,
      scope: 'PUBLIC_QA',
    });
    if (!parentDoc) {
      throw new ApiError(404, 'Parent question not found.');
    }
  }

  const msg = await DiscussionMessage.create({
    project: project._id,
    scope: 'PUBLIC_QA',
    author: req.user._id,
    parentMessage: parentDoc ? parentDoc._id : null,
    content,
  });

  await msg.populate('author', 'name role');

  if (!project.owner.equals(req.user._id)) {
    await createNotification({
      recipient: project.owner,
      sender: req.user._id,
      type: 'GENERAL',
      title: 'New Project Question',
      message: `${req.user.name} posted a question on "${project.title}".`,
      link: `/projects/${project._id}`,
      relatedEntity: { model: 'Project', id: project._id },
    });
  } else if (parentDoc && !parentDoc.author.equals(req.user._id)) {
    await createNotification({
      recipient: parentDoc.author,
      sender: req.user._id,
      type: 'GENERAL',
      title: 'Your Project Question Was Answered',
      message: `${req.user.name} replied to your question on "${project.title}".`,
      link: `/projects/${project._id}`,
      relatedEntity: { model: 'Project', id: project._id },
    });
  }

  return sendSuccess(res, 201, 'Question posted', { message: msg });
});

exports.togglePinMessage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid message identifier.');
  }

  const msg = await DiscussionMessage.findById(id);
  if (!msg) throw new ApiError(404, 'Message not found.');

  const project = await Project.findById(msg.project);
  if (!project || (!project.owner.equals(req.user._id) && req.user.role !== 'ADMIN')) {
    throw new ApiError(403, 'Only the project owner or administrator can pin messages.');
  }

  msg.isPinned = !msg.isPinned;
  await msg.save();

  return sendSuccess(res, 200, msg.isPinned ? 'Message pinned' : 'Message unpinned', {
    message: msg,
  });
});

exports.deleteMessage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid message identifier.');
  }

  const msg = await DiscussionMessage.findById(id);
  if (!msg) throw new ApiError(404, 'Message not found.');

  const project = await Project.findById(msg.project);
  const isAllowed =
    msg.author.equals(req.user._id) ||
    req.user.role === 'ADMIN' ||
    (project && project.owner.equals(req.user._id));

  if (!isAllowed) {
    throw new ApiError(403, 'You are not authorized to delete this message.');
  }

  await DiscussionMessage.deleteMany({
    $or: [{ _id: msg._id }, { parentMessage: msg._id }],
  });

  return sendSuccess(res, 200, 'Message deleted', {});
});

exports.getWorkspaceChat = asyncHandler(async (req, res) => {
  const { workspace } = await findWorkspaceWithAccess(req.params.workspaceId, req.user);

  const messages = await DiscussionMessage.find({
    workspace: workspace._id,
    scope: 'WORKSPACE_CHAT',
  })
    .populate('author', 'name role')
    .sort({ createdAt: 1 })
    .limit(200);

  return sendSuccess(res, 200, 'Workspace chat retrieved', { messages });
});

exports.postWorkspaceChat = asyncHandler(async (req, res) => {
  const { workspace } = await findWorkspaceWithAccess(req.params.workspaceId, req.user);
  const { content } = messageBodySchema.parse(req.body);

  const msg = await DiscussionMessage.create({
    project: workspace.project._id,
    workspace: workspace._id,
    scope: 'WORKSPACE_CHAT',
    author: req.user._id,
    content,
  });

  await msg.populate('author', 'name role');
  return sendSuccess(res, 201, 'Message sent', { message: msg });
});
