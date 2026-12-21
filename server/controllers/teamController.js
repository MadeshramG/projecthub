const mongoose = require('mongoose');
const Team = require('../models/Team');
const Project = require('../models/Project');
const StudentProfile = require('../models/StudentProfile');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { logActivity } = require('../services/activityService');
const { syncStudentGamification } = require('../services/gamificationService');

const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.createTeam = asyncHandler(async (req, res) => {
  const { name, description, projectId, maxSize, isOpenForRequests } = req.body;

  let resolvedMaxSize = maxSize || 5;
  let linkedProject = null;

  if (projectId) {
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      throw new ApiError(400, 'Invalid project identifier.');
    }
    const project = await Project.findById(projectId);
    if (!project || project.status === 'REMOVED') {
      throw new ApiError(404, 'Associated project not found.');
    }
    if (resolvedMaxSize > project.requiredTeamSize) {
      resolvedMaxSize = project.requiredTeamSize;
    }
    linkedProject = project._id;
  }

  const team = await Team.create({
    name,
    description: description || '',
    project: linkedProject,
    leader: req.user._id,
    members: [
      {
        user: req.user._id,
        role: 'Team Leader',
        joinedAt: new Date(),
      },
    ],
    maxSize: resolvedMaxSize,
    isOpenForRequests: isOpenForRequests !== undefined ? isOpenForRequests : true,
  });

  await syncStudentGamification(req.user._id);

  await logActivity({
    actor: req.user._id,
    action: 'TEAM_CREATED',
    entityType: 'Team',
    entityId: team._id,
    req,
  });

  return sendSuccess(res, 201, 'Team created successfully', { team });
});

exports.listTeams = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 12, 50);
  const { search, openOnly, projectId } = req.query;

  const filter = {};
  if (openOnly === 'true') filter.isOpenForRequests = true;
  if (projectId && mongoose.Types.ObjectId.isValid(projectId)) filter.project = projectId;
  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { description: regex }];
  }

  const [teams, total] = await Promise.all([
    Team.find(filter)
      .populate('leader', 'name email')
      .populate('project', 'title category requiredTeamSize')
      .populate('members.user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Team.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    'Teams retrieved successfully',
    { teams },
    buildPaginationMeta({ page, limit, total })
  );
});

exports.getMyTeams = asyncHandler(async (req, res) => {
  const teams = await Team.find({
    $or: [{ leader: req.user._id }, { 'members.user': req.user._id }],
  })
    .populate('leader', 'name email')
    .populate('project', 'title category requiredTeamSize availablePositions status')
    .populate('members.user', 'name email')
    .sort({ createdAt: -1 });

  return sendSuccess(res, 200, 'Your teams retrieved', { teams });
});

exports.getTeamById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid team identifier.');
  }

  const team = await Team.findById(id)
    .populate('leader', 'name email')
    .populate('project', 'title category requiredTeamSize availablePositions status')
    .populate('members.user', 'name email');

  if (!team) {
    throw new ApiError(404, 'Team not found.');
  }

  const memberIds = team.members.map((m) => m.user?._id).filter(Boolean);
  const profiles = await StudentProfile.find({ user: { $in: memberIds } }).select(
    'user fullName collegeName department technicalSkills profilePicture portfolioSlug'
  );
  const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));

  const membersWithProfiles = team.members.map((m) => ({
    ...m.toObject(),
    profile: profileMap.get(m.user?._id?.toString()) || null,
  }));

  return sendSuccess(res, 200, 'Team details retrieved', {
    team: {
      ...team.toObject(),
      members: membersWithProfiles,
    },
  });
});

exports.updateTeam = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid team identifier.');
  }

  const team = await Team.findById(id);
  if (!team) {
    throw new ApiError(404, 'Team not found.');
  }

  if (!team.leader.equals(req.user._id)) {
    throw new ApiError(403, 'Only the team leader can update team details.');
  }

  if (req.body.maxSize !== undefined && req.body.maxSize < team.members.length) {
    throw new ApiError(
      400,
      `Maximum size cannot be smaller than current member count (${team.members.length}).`
    );
  }

  if (req.body.projectId !== undefined) {
    if (req.body.projectId) {
      if (!mongoose.Types.ObjectId.isValid(req.body.projectId)) {
        throw new ApiError(400, 'Invalid project identifier.');
      }
      const proj = await Project.findById(req.body.projectId);
      if (!proj) throw new ApiError(404, 'Project not found.');
      if ((req.body.maxSize || team.maxSize) > proj.requiredTeamSize) {
        throw new ApiError(
          400,
          `Team max size cannot exceed project team size (${proj.requiredTeamSize}).`
        );
      }
      team.project = proj._id;
    } else {
      team.project = null;
    }
  }

  if (req.body.name !== undefined) team.name = req.body.name;
  if (req.body.description !== undefined) team.description = req.body.description;
  if (req.body.maxSize !== undefined) team.maxSize = req.body.maxSize;
  if (req.body.isOpenForRequests !== undefined) {
    team.isOpenForRequests = req.body.isOpenForRequests;
  }

  await team.save();
  return sendSuccess(res, 200, 'Team updated successfully', { team });
});

exports.assignMemberRole = asyncHandler(async (req, res) => {
  const { id, memberId } = req.params;
  const { role } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(memberId)) {
    throw new ApiError(400, 'Invalid team or member identifier.');
  }

  const team = await Team.findById(id);
  if (!team) {
    throw new ApiError(404, 'Team not found.');
  }

  if (!team.leader.equals(req.user._id)) {
    throw new ApiError(403, 'Only the team leader can assign member roles.');
  }

  const member = team.members.find((m) => m.user.toString() === memberId);
  if (!member) {
    throw new ApiError(404, 'User is not a member of this team.');
  }

  member.role = role;
  await team.save();

  return sendSuccess(res, 200, 'Member role updated', { team });
});

exports.removeMember = asyncHandler(async (req, res) => {
  const { id, memberId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(memberId)) {
    throw new ApiError(400, 'Invalid team or member identifier.');
  }

  const team = await Team.findById(id);
  if (!team) {
    throw new ApiError(404, 'Team not found.');
  }

  const isLeader = team.leader.equals(req.user._id);
  const isSelf = req.user._id.toString() === memberId;

  if (!isLeader && !isSelf) {
    throw new ApiError(403, 'Only the team leader or the member themselves can remove a member.');
  }

  if (team.leader.toString() === memberId) {
    throw new ApiError(400, 'Team leader cannot be removed without deleting or transferring the team.');
  }

  const before = team.members.length;
  team.members = team.members.filter((m) => m.user.toString() !== memberId);
  if (team.members.length === before) {
    throw new ApiError(404, 'Member not found in this team.');
  }

  await team.save();
  return sendSuccess(res, 200, 'Member removed from team', { team });
});

exports.leaveTeam = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid team identifier.');
  }

  const team = await Team.findById(id);
  if (!team) {
    throw new ApiError(404, 'Team not found.');
  }

  if (team.leader.equals(req.user._id)) {
    throw new ApiError(400, 'As team leader, delete the team instead of leaving.');
  }

  team.members = team.members.filter((m) => !m.user.equals(req.user._id));
  await team.save();

  return sendSuccess(res, 200, 'You have left the team', { team });
});

exports.deleteTeam = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid team identifier.');
  }

  const team = await Team.findById(id);
  if (!team) {
    throw new ApiError(404, 'Team not found.');
  }

  if (!team.leader.equals(req.user._id)) {
    throw new ApiError(403, 'Only the team leader can delete this team.');
  }

  await Team.deleteOne({ _id: team._id });
  return sendSuccess(res, 200, 'Team deleted successfully', {});
});
