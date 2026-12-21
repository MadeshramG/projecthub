const mongoose = require('mongoose');

const docSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    storageType: { type: String, enum: ['cloudinary', 'local'], default: 'local' },
  },
  { _id: true }
);

const verificationRequestSchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'OrganizationProfile',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    registrationNumber: {
      type: String,
      trim: true,
      default: '',
    },
    supportingNotes: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: '',
    },
    documents: {
      type: [docSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
    },
    reviewNotes: {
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
  },
  {
    timestamps: true,
  }
);

verificationRequestSchema.index({ status: 1, createdAt: -1 });
verificationRequestSchema.index({ organization: 1 });

module.exports = mongoose.model('VerificationRequest', verificationRequestSchema);
