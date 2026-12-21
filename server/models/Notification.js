const mongoose = require('mongoose');

const NOTIFICATION_TYPES = [
  'NEW_APPLICATION',
  'APPLICATION_ACCEPTED',
  'APPLICATION_REJECTED',
  'TEAM_INVITATION',
  'INVITATION_ACCEPTED',
  'JOIN_REQUEST',
  'NEW_PROJECT',
  'UPCOMING_DEADLINE',
  'NEW_TASK',
  'MILESTONE_UPDATE',
  'SUBMISSION_APPROVED',
  'REVISION_REQUESTED',
  'NEW_REVIEW',
  'VERIFICATION_UPDATE',
  'ACCOUNT_UPDATE',
  'GENERAL',
];

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      default: 'GENERAL',
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 600,
    },
    link: {
      type: String,
      trim: true,
      default: '/notifications',
    },
    relatedEntity: {
      model: { type: String, default: '' },
      id: { type: mongoose.Schema.Types.ObjectId, default: null },
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
module.exports.NOTIFICATION_TYPES = NOTIFICATION_TYPES;
