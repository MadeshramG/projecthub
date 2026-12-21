const mongoose = require('mongoose');

const APPLICATION_STATUSES = ['PENDING', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED', 'WITHDRAWN'];

const applicationSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    applicationType: {
      type: String,
      enum: ['INDIVIDUAL', 'TEAM'],
      default: 'INDIVIDUAL',
    },
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      default: null,
    },
    coverLetter: {
      type: String,
      required: [true, 'Cover letter is required'],
      trim: true,
      minlength: [20, 'Cover letter must be at least 20 characters'],
      maxlength: [2500, 'Cover letter cannot exceed 2500 characters'],
    },
    relevantSkills: {
      type: [String],
      default: [],
    },
    githubProfile: {
      type: String,
      trim: true,
      default: '',
    },
    portfolioUrl: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'PENDING',
    },
    selectionNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    screeningAnswers: {
      type: [
        {
          question: { type: String, trim: true },
          answer: { type: String, trim: true, maxlength: 1500 },
        },
      ],
      default: [],
    },
    interviewSchedule: {
      scheduledAt: { type: Date, default: null },
      meetingUrl: { type: String, trim: true, default: '' },
      notes: { type: String, trim: true, maxlength: 1000, default: '' },
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate non-withdrawn applications by the same student for the same project
applicationSchema.index(
  { project: 1, applicant: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $ne: 'WITHDRAWN' } },
  }
);
applicationSchema.index({ applicant: 1, createdAt: -1 });
applicationSchema.index({ project: 1, status: 1 });

module.exports = mongoose.model('Application', applicationSchema);
module.exports.APPLICATION_STATUSES = APPLICATION_STATUSES;
