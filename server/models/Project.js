const mongoose = require('mongoose');

const PROJECT_CATEGORIES = [
  'Web Development',
  'Mobile App Development',
  'Artificial Intelligence',
  'Machine Learning',
  'Data Science',
  'Cybersecurity',
  'Internet of Things',
  'Cloud Computing',
  'Blockchain',
  'UI/UX Design',
  'Software Development',
  'Research',
  'Other',
];

const PROJECT_TYPES = [
  'Student Idea',
  'Company Project',
  'Startup Project',
  'Open Source Project',
  'Research Project',
];

const PROJECT_STATUSES = [
  'DRAFT',
  'OPEN',
  'PAUSED',
  'CLOSED',
  'IN_PROGRESS',
  'COMPLETED',
  'REMOVED',
];

const fileAssetSchema = new mongoose.Schema(
  {
    url: { type: String, default: '' },
    publicId: { type: String, default: '' },
    storageType: { type: String, enum: ['cloudinary', 'local', ''], default: '' },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ownerRole: {
      type: String,
      enum: ['STUDENT', 'ORGANIZATION'],
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
      minlength: [5, 'Project title must be at least 5 characters'],
      maxlength: [150, 'Project title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      required: [true, 'Project description is required'],
      trim: true,
      minlength: [20, 'Description must be at least 20 characters'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    objectives: {
      type: [String],
      default: [],
    },
    category: {
      type: String,
      enum: PROJECT_CATEGORIES,
      required: [true, 'Category is required'],
    },
    projectType: {
      type: String,
      enum: PROJECT_TYPES,
      required: [true, 'Project type is required'],
    },
    requiredSkills: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one required skill must be specified',
      },
    },
    experienceLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Intermediate',
    },
    duration: {
      type: String,
      required: [true, 'Project duration is required'],
      trim: true,
    },
    applicationDeadline: {
      type: Date,
      required: [true, 'Application deadline is required'],
    },
    requiredTeamSize: {
      type: Number,
      required: [true, 'Required team size is required'],
      min: [1, 'Team size must be at least 1'],
      max: [20, 'Team size cannot exceed 20'],
    },
    acceptedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    availablePositions: {
      type: Number,
      default: 1,
      min: 0,
    },
    participationType: {
      type: String,
      enum: ['Individual', 'Team', 'Both'],
      default: 'Both',
    },
    workMode: {
      type: String,
      enum: ['Remote', 'On-site', 'Hybrid'],
      default: 'Remote',
    },
    location: {
      type: String,
      trim: true,
      default: 'Remote',
    },
    banner: {
      type: fileAssetSchema,
      default: () => ({ url: '', publicId: '', storageType: '' }),
    },
    status: {
      type: String,
      enum: PROJECT_STATUSES,
      default: 'OPEN',
    },
    visibility: {
      type: String,
      enum: ['PUBLIC', 'HIDDEN'],
      default: 'PUBLIC',
    },
    bookmarks: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
    bookmarksCount: {
      type: Number,
      default: 0,
    },
    applicantsCount: {
      type: Number,
      default: 0,
    },
    viewsCount: {
      type: Number,
      default: 0,
    },
    githubRepoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    screeningQuestions: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

projectSchema.index({ title: 'text', description: 'text', requiredSkills: 'text' });
projectSchema.index({ status: 1, visibility: 1, category: 1, projectType: 1 });
projectSchema.index({ owner: 1, createdAt: -1 });
projectSchema.index({ applicantsCount: -1, createdAt: -1 });
projectSchema.index({ applicationDeadline: 1 });

projectSchema.pre('save', function (next) {
  this.availablePositions = Math.max(0, this.requiredTeamSize - (this.acceptedCount || 0));
  this.bookmarksCount = Array.isArray(this.bookmarks) ? this.bookmarks.length : 0;
  next();
});

module.exports = mongoose.model('Project', projectSchema);
module.exports.PROJECT_CATEGORIES = PROJECT_CATEGORIES;
module.exports.PROJECT_TYPES = PROJECT_TYPES;
module.exports.PROJECT_STATUSES = PROJECT_STATUSES;
