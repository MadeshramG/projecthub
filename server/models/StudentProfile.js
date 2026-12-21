const mongoose = require('mongoose');

const fileAssetSchema = new mongoose.Schema(
  {
    url: { type: String, default: '' },
    publicId: { type: String, default: '' },
    storageType: { type: String, enum: ['cloudinary', 'local', ''], default: '' },
  },
  { _id: false }
);

const experienceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    organization: { type: String, trim: true, default: '' },
    duration: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { _id: true }
);

const achievementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    issuer: { type: String, trim: true, default: '' },
    year: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { _id: true }
);

const certificateSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    issuer: { type: String, trim: true, default: '' },
    issuedDate: { type: String, trim: true, default: '' },
    credentialUrl: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const studentProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    profilePicture: {
      type: fileAssetSchema,
      default: () => ({ url: '', publicId: '', storageType: '' }),
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    collegeName: {
      type: String,
      required: [true, 'College name is required'],
      trim: true,
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
    },
    academicYear: {
      type: String,
      required: [true, 'Academic year is required'],
      trim: true,
    },
    phoneNumber: {
      type: String,
      trim: true,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [1200, 'Bio cannot exceed 1200 characters'],
      default: '',
    },
    technicalSkills: {
      type: [String],
      default: [],
    },
    programmingLanguages: {
      type: [String],
      default: [],
    },
    frameworks: {
      type: [String],
      default: [],
    },
    toolsAndTechnologies: {
      type: [String],
      default: [],
    },
    githubUrl: { type: String, trim: true, default: '' },
    linkedinUrl: { type: String, trim: true, default: '' },
    portfolioUrl: { type: String, trim: true, default: '' },
    areasOfInterest: {
      type: [String],
      default: [],
    },
    previousExperience: {
      type: [experienceSchema],
      default: [],
    },
    achievements: {
      type: [achievementSchema],
      default: [],
    },
    certificates: {
      type: [certificateSchema],
      default: [],
    },
    profileVisibility: {
      type: String,
      enum: ['PUBLIC', 'PRIVATE'],
      default: 'PUBLIC',
    },
    portfolioSlug: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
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
    points: {
      type: Number,
      default: 0,
      min: 0,
    },
    badges: {
      type: [
        {
          code: { type: String, required: true },
          label: { type: String, required: true },
          earnedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    completionPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
  },
  {
    timestamps: true,
  }
);

studentProfileSchema.index({ collegeName: 1, department: 1 });
studentProfileSchema.index({ technicalSkills: 1 });
studentProfileSchema.index({ profileVisibility: 1 });

studentProfileSchema.methods.computeCompletion = function () {
  const checks = [
    Boolean(this.fullName),
    Boolean(this.collegeName),
    Boolean(this.department),
    Boolean(this.academicYear),
    Boolean(this.bio && this.bio.trim().length >= 20),
    Boolean(this.profilePicture && this.profilePicture.url),
    Array.isArray(this.technicalSkills) && this.technicalSkills.length > 0,
    Array.isArray(this.programmingLanguages) && this.programmingLanguages.length > 0,
    Boolean(this.githubUrl || this.linkedinUrl || this.portfolioUrl),
    Array.isArray(this.areasOfInterest) && this.areasOfInterest.length > 0,
  ];
  const score = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  this.completionPercentage = score;
  return score;
};

studentProfileSchema.pre('save', function (next) {
  if (!this.portfolioSlug && this.fullName) {
    const base = this.fullName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);
    const suffix = this._id.toString().slice(-6);
    this.portfolioSlug = `${base || 'student'}-${suffix}`;
  }
  this.computeCompletion();
  next();
});

module.exports = mongoose.model('StudentProfile', studentProfileSchema);
