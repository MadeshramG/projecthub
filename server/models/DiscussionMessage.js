const mongoose = require('mongoose');

const discussionMessageSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProjectWorkspace',
      default: null,
    },
    scope: {
      type: String,
      enum: ['PUBLIC_QA', 'WORKSPACE_CHAT'],
      required: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    parentMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DiscussionMessage',
      default: null,
    },
    content: {
      type: String,
      required: [true, 'Message content is required'],
      trim: true,
      minlength: [1, 'Message cannot be empty'],
      maxlength: [2000, 'Message cannot exceed 2000 characters'],
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

discussionMessageSchema.index({ project: 1, scope: 1, createdAt: -1 });
discussionMessageSchema.index({ workspace: 1, scope: 1, createdAt: 1 });

module.exports = mongoose.model('DiscussionMessage', discussionMessageSchema);
