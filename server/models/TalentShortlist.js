const mongoose = require('mongoose');

const talentShortlistSchema = new mongoose.Schema(
  {
    organizationUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    studentUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    invitedProject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
    },
    invitedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

talentShortlistSchema.index({ organizationUser: 1, studentUser: 1 }, { unique: true });

module.exports = mongoose.model('TalentShortlist', talentShortlistSchema);
