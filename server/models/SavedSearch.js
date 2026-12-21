const mongoose = require('mongoose');

const savedSearchSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Preset name is required'],
      trim: true,
      minlength: [2, 'Preset name must be at least 2 characters'],
      maxlength: [80, 'Preset name cannot exceed 80 characters'],
    },
    filters: {
      search: { type: String, default: '' },
      category: { type: String, default: '' },
      projectType: { type: String, default: '' },
      skill: { type: String, default: '' },
      duration: { type: String, default: '' },
      participationType: { type: String, default: '' },
      status: { type: String, default: 'ALL' },
      sort: { type: String, default: 'newest' },
    },
  },
  {
    timestamps: true,
  }
);

savedSearchSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('SavedSearch', savedSearchSchema);
