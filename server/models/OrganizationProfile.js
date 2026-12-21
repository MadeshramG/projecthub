const mongoose = require('mongoose');

const fileAssetSchema = new mongoose.Schema(
  {
    url: { type: String, default: '' },
    publicId: { type: String, default: '' },
    storageType: { type: String, enum: ['cloudinary', 'local', ''], default: '' },
  },
  { _id: false }
);

const ORGANIZATION_TYPES = [
  'Startup',
  'Software Company',
  'Enterprise',
  'NGO',
  'Research Lab',
  'University Lab',
  'Independent Provider',
  'Other',
];

const organizationProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    organizationName: {
      type: String,
      required: [true, 'Organization name is required'],
      trim: true,
    },
    logo: {
      type: fileAssetSchema,
      default: () => ({ url: '', publicId: '', storageType: '' }),
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    industry: {
      type: String,
      trim: true,
      default: '',
    },
    organizationType: {
      type: String,
      enum: ORGANIZATION_TYPES,
      required: [true, 'Organization type is required'],
    },
    website: {
      type: String,
      trim: true,
      default: '',
    },
    officialEmail: {
      type: String,
      required: [true, 'Official email is required'],
      lowercase: true,
      trim: true,
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    contactPerson: {
      type: String,
      required: [true, 'Contact person is required'],
      trim: true,
    },
    contactNumber: {
      type: String,
      required: [true, 'Contact number is required'],
      trim: true,
    },
    socialLinks: {
      linkedin: { type: String, trim: true, default: '' },
      github: { type: String, trim: true, default: '' },
      twitter: { type: String, trim: true, default: '' },
      other: { type: String, trim: true, default: '' },
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    verificationStatus: {
      type: String,
      enum: ['UNVERIFIED', 'PENDING', 'APPROVED', 'REJECTED'],
      default: 'UNVERIFIED',
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

organizationProfileSchema.index({ organizationName: 1 });
organizationProfileSchema.index({ isVerified: 1, verificationStatus: 1 });

module.exports = mongoose.model('OrganizationProfile', organizationProfileSchema);
module.exports.ORGANIZATION_TYPES = ORGANIZATION_TYPES;
