const mongoose = require('mongoose');
const { TEAM_ROLES } = require('./Team');

const teamInvitationSchema = new mongoose.Schema(
  {
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['INVITATION', 'JOIN_REQUEST'],
      required: true,
    },
    proposedRole: {
      type: String,
      enum: TEAM_ROLES,
      default: 'Other',
    },
    message: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    status: {
      type: String,
      enum: ['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED'],
      default: 'PENDING',
    },
    respondedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

teamInvitationSchema.index({ recipient: 1, status: 1 });
teamInvitationSchema.index({ team: 1, status: 1 });

module.exports = mongoose.model('TeamInvitation', teamInvitationSchema);
