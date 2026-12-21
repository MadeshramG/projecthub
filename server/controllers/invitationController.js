const mongoose = require('mongoose');
const Team = require('../models/Team');
const TeamInvitation = require('../models/TeamInvitation');
const Project = require('../models/Project');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');
const { syncStudentGamification } = require('../services/gamificationService');

exports.createInvitation = asyncHandler(async (req, res) => {
  const { teamId, recipientId, type, proposedRole, message } = req.body;

  if (!mongoose.Types.ObjectId.isValid(teamId)) {
    throw new ApiError(400, 'Invalid team identifier.');
  }

  const team = await Team.findById(teamId);
  if (!team) {
    throw new ApiError(404, 'Team not found.');
  }

  if (team.members.length >= team.maxSize) {
    throw new ApiError(400, 'This team has already reached its maximum member capacity.');
  }

  let targetRecipient;
  if (type === 'INVITATION') {
    if (!team.leader.equals(req.user._id)) {
      throw new ApiError(403, 'Only the team leader can invite students.');
    }
    if (!recipientId || !mongoose.Types.ObjectId.isValid(recipientId)) {
      throw new ApiError(400, 'A valid student recipient is required.');
    }
    const student = await User.findOne({ _id: recipientId, role: 'STUDENT', status: 'ACTIVE' });
    if (!student) {
      throw new ApiError(404, 'Target student not found.');
    }
    targetRecipient = student._id;
    if (team.members.some((m) => m.user.equals(targetRecipient))) {
      throw new ApiError(409, 'This student is already a member of the team.');
    }
  } else {
    // JOIN_REQUEST
    if (!team.isOpenForRequests) {
      throw new ApiError(400, 'This team is not accepting join requests.');
    }
    if (team.members.some((m) => m.user.equals(req.user._id))) {
      throw new ApiError(409, 'You are already a member of this team.');
    }
    targetRecipient = team.leader;
  }

  const duplicate = await TeamInvitation.findOne({
    team: team._id,
    type,
    status: 'PENDING',
    ...(type === 'INVITATION'
      ? { recipient: targetRecipient }
      : { sender: req.user._id }),
  });

  if (duplicate) {
    throw new ApiError(409, 'A pending invitation or join request already exists.');
  }

  const invitation = await TeamInvitation.create({
    team: team._id,
    sender: req.user._id,
    recipient: targetRecipient,
    type,
    proposedRole: proposedRole || 'Other',
    message: message || '',
    status: 'PENDING',
  });

  await createNotification({
    recipient: targetRecipient,
    sender: req.user._id,
    type: type === 'INVITATION' ? 'TEAM_INVITATION' : 'JOIN_REQUEST',
    title: type === 'INVITATION' ? 'Team Invitation Received' : 'New Team Join Request',
    message:
      type === 'INVITATION'
        ? `${req.user.name} invited you to join team "${team.name}" as ${proposedRole || 'Member'}.`
        : `${req.user.name} requested to join your team "${team.name}".`,
    link: '/student/teams',
    relatedEntity: { model: 'TeamInvitation', id: invitation._id },
  });

  return sendSuccess(
    res,
    201,
    type === 'INVITATION' ? 'Invitation sent to student' : 'Join request sent to team leader',
    { invitation }
  );
});

exports.getMyInvitations = asyncHandler(async (req, res) => {
  const [incoming, outgoing] = await Promise.all([
    TeamInvitation.find({ recipient: req.user._id })
      .populate('team', 'name maxSize members project')
      .populate('sender', 'name email')
      .sort({ createdAt: -1 }),
    TeamInvitation.find({ sender: req.user._id })
      .populate('team', 'name maxSize members project')
      .populate('recipient', 'name email')
      .sort({ createdAt: -1 }),
  ]);

  return sendSuccess(res, 200, 'Invitations retrieved', { incoming, outgoing });
});

exports.respondToInvitation = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { decision } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid invitation identifier.');
  }

  const invitation = await TeamInvitation.findById(id);
  if (!invitation) {
    throw new ApiError(404, 'Invitation not found.');
  }

  if (invitation.status !== 'PENDING') {
    throw new ApiError(400, `This invitation has already been ${invitation.status}.`);
  }

  if (!invitation.recipient.equals(req.user._id)) {
    throw new ApiError(403, 'You are not authorized to respond to this invitation.');
  }

  const team = await Team.findById(invitation.team);
  if (!team) {
    throw new ApiError(404, 'Associated team no longer exists.');
  }

  if (decision === 'ACCEPTED') {
    if (team.members.length >= team.maxSize) {
      throw new ApiError(400, 'Team has already reached maximum capacity.');
    }

    if (team.project) {
      const project = await Project.findById(team.project);
      if (project && team.members.length + 1 > project.requiredTeamSize) {
        throw new ApiError(
          400,
          `Adding this member would exceed the project team size limit (${project.requiredTeamSize}).`
        );
      }
    }

    const memberUserId =
      invitation.type === 'INVITATION' ? invitation.recipient : invitation.sender;

    if (!team.members.some((m) => m.user.equals(memberUserId))) {
      team.members.push({
        user: memberUserId,
        role: invitation.proposedRole || 'Other',
        joinedAt: new Date(),
      });
      await team.save();
      await syncStudentGamification(memberUserId);
    }

    await createNotification({
      recipient: invitation.sender,
      sender: req.user._id,
      type: 'INVITATION_ACCEPTED',
      title:
        invitation.type === 'INVITATION' ? 'Team Invitation Accepted' : 'Join Request Approved',
      message: `${req.user.name} accepted ${
        invitation.type === 'INVITATION' ? 'your invitation to' : 'your request to join'
      } team "${team.name}".`,
      link: '/student/teams',
      relatedEntity: { model: 'Team', id: team._id },
    });
  }

  invitation.status = decision;
  invitation.respondedAt = new Date();
  await invitation.save();

  return sendSuccess(res, 200, `Invitation ${decision.toLowerCase()}`, { invitation, team });
});
