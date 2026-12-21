const mongoose = require('mongoose');
const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const {
  findWorkspaceWithAccess,
  recalculateWorkspaceProgress,
} = require('../services/workspaceService');
const { createNotification } = require('../services/notificationService');

exports.createTask = asyncHandler(async (req, res) => {
  const { workspaceId, milestoneId, title, description, assignedTo, priority, deadline, status } =
    req.body;

  const { workspace } = await findWorkspaceWithAccess(workspaceId, req.user);

  const task = await Task.create({
    workspace: workspace._id,
    project: workspace.project._id,
    milestone: milestoneId && mongoose.Types.ObjectId.isValid(milestoneId) ? milestoneId : null,
    title,
    description: description || '',
    assignedTo: assignedTo && mongoose.Types.ObjectId.isValid(assignedTo) ? assignedTo : null,
    priority: priority || 'Medium',
    deadline: deadline || null,
    status: status || 'To Do',
    createdBy: req.user._id,
    completedAt: status === 'Completed' ? new Date() : null,
  });

  const progress = await recalculateWorkspaceProgress(workspace._id);

  if (task.assignedTo && !task.assignedTo.equals(req.user._id)) {
    await createNotification({
      recipient: task.assignedTo,
      sender: req.user._id,
      type: 'NEW_TASK',
      title: 'New Task Assigned',
      message: `You have been assigned task "${task.title}" in "${workspace.project.title}".`,
      link: `/workspace/${workspace.project._id}`,
      relatedEntity: { model: 'Task', id: task._id },
    });
  }

  await task.populate('assignedTo', 'name email');

  return sendSuccess(res, 201, 'Task created successfully', {
    task,
    progressPercentage: progress,
  });
});

exports.updateTask = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid task identifier.');
  }

  const task = await Task.findById(id);
  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  const { workspace } = await findWorkspaceWithAccess(task.workspace, req.user);

  const previousAssignee = task.assignedTo?.toString();
  const fields = ['title', 'description', 'priority', 'deadline', 'status'];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      task[field] = req.body[field];
    }
  }
  if (req.body.assignedTo !== undefined) {
    task.assignedTo =
      req.body.assignedTo && mongoose.Types.ObjectId.isValid(req.body.assignedTo)
        ? req.body.assignedTo
        : null;
  }
  if (req.body.milestoneId !== undefined) {
    task.milestone =
      req.body.milestoneId && mongoose.Types.ObjectId.isValid(req.body.milestoneId)
        ? req.body.milestoneId
        : null;
  }

  if (req.body.status === 'Completed' && !task.completedAt) {
    task.completedAt = new Date();
  } else if (req.body.status && req.body.status !== 'Completed') {
    task.completedAt = null;
  }

  await task.save();
  const progress = await recalculateWorkspaceProgress(workspace._id);

  if (
    task.assignedTo &&
    task.assignedTo.toString() !== previousAssignee &&
    !task.assignedTo.equals(req.user._id)
  ) {
    await createNotification({
      recipient: task.assignedTo,
      sender: req.user._id,
      type: 'NEW_TASK',
      title: 'Task Assigned to You',
      message: `Task "${task.title}" in "${workspace.project.title}" was assigned to you.`,
      link: `/workspace/${workspace.project._id}`,
      relatedEntity: { model: 'Task', id: task._id },
    });
  }

  await task.populate('assignedTo', 'name email');

  return sendSuccess(res, 200, 'Task updated successfully', {
    task,
    progressPercentage: progress,
  });
});

exports.deleteTask = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid task identifier.');
  }

  const task = await Task.findById(id);
  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  const { workspace } = await findWorkspaceWithAccess(task.workspace, req.user);
  await Task.deleteOne({ _id: task._id });

  const progress = await recalculateWorkspaceProgress(workspace._id);
  return sendSuccess(res, 200, 'Task deleted', { progressPercentage: progress });
});
