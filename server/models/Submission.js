const mongoose = require('mongoose');

const fileItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    storageType: { type: String, enum: ['cloudinary', 'local'], default: 'local' },
    fileType: { type: String, default: '' },
    size: { type: Number, default: 0 },
  },
  { _id: true }
);

const submissionSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProjectWorkspace',
      required: true,
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    teamMembers: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
    summary: {
      type: String,
      required: [true, 'Project summary is required'],
      trim: true,
      maxlength: 3000,
    },
    githubRepoUrl: {
      type: String,
      required: [true, 'GitHub repository URL is required'],
      trim: true,
    },
    liveUrl: {
      type: String,
      trim: true,
      default: '',
    },
    documentationUrl: {
      type: String,
      trim: true,
      default: '',
    },
    screenshots: {
      type: [fileItemSchema],
      default: [],
    },
    supportingFiles: {
      type: [fileItemSchema],
      default: [],
    },
    completionNotes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    status: {
      type: String,
      enum: ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'MODIFICATION_REQUESTED'],
      default: 'SUBMITTED',
    },
    ownerFeedback: {
      type: String,
      trim: true,
      maxlength: 2000,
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
  },
  {
    timestamps: true,
  }
);

submissionSchema.index({ project: 1, createdAt: -1 });
submissionSchema.index({ submittedBy: 1 });
submissionSchema.index({ teamMembers: 1, status: 1 });

module.exports = mongoose.model('Submission', submissionSchema);
