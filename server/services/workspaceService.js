const mongoose = require('mongoose');
const ProjectWorkspace = require('../models/ProjectWorkspace');
const Milestone = require('../models/Milestone');
const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');

const findWorkspaceWithAccess = async (idOrProjectId, user, requireOwnerOrLeader = false) => {
  if (!mongoose.Types.ObjectId.isValid(idOrProjectId)) {
    throw new ApiError(400, 'Invalid workspace or project identifier.');
  }

  const workspace = await ProjectWorkspace.findOne({
    $or: [{ _id: idOrProjectId }, { project: idOrProjectId }],
  })
    .populate('project')
    .populate('owner', 'name email role')
    .populate('members.user', 'name email role');

  if (!workspace) {
    throw new ApiError(404, 'Project workspace not found.');
  }

  const isAdmin = user.role === 'ADMIN';
  const isOwner = workspace.owner._id.equals(user._id);
  const memberEntry = workspace.members.find((m) => m.user._id.equals(user._id));

  if (!isAdmin && !isOwner && !memberEntry) {
    throw new ApiError(403, 'Only authorized project participants can access this workspace.');
  }

  if (requireOwnerOrLeader && !isAdmin && !isOwner && memberEntry?.role !== 'Team Leader') {
    throw new ApiError(
      403,
      'Only the project owner, team leader, or administrator can perform this action.'
    );
  }

  return { workspace, isOwner, isAdmin, memberEntry };
};

const recalculateWorkspaceProgress = async (workspaceId) => {
  const [milestones, tasks] = await Promise.all([
    Milestone.find({ workspace: workspaceId }).select('status'),
    Task.find({ workspace: workspaceId }).select('status'),
  ]);

  const mTotal = milestones.length;
  const mDone = milestones.filter((m) => m.status === 'APPROVED').length;
  const tTotal = tasks.length;
  const tDone = tasks.filter((t) => t.status === 'Completed').length;

  let progress = 0;
  if (mTotal > 0 && tTotal > 0) {
    progress = Math.round(((mDone / mTotal) * 0.6 + (tDone / tTotal) * 0.4) * 100);
  } else if (mTotal > 0) {
    progress = Math.round((mDone / mTotal) * 100);
  } else if (tTotal > 0) {
    progress = Math.round((tDone / tTotal) * 100);
  }

  await ProjectWorkspace.findByIdAndUpdate(workspaceId, { progressPercentage: progress });
  return progress;
};

module.exports = {
  findWorkspaceWithAccess,
  recalculateWorkspaceProgress,
};
