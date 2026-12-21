const mongoose = require('mongoose');
const { z } = require('zod');
const Review = require('../models/Review');
const Project = require('../models/Project');
const ProjectWorkspace = require('../models/ProjectWorkspace');
const StudentProfile = require('../models/StudentProfile');
const OrganizationProfile = require('../models/OrganizationProfile');
const Report = require('../models/Report');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');
const { syncStudentGamification } = require('../services/gamificationService');

const createReviewSchema = z.object({
  reviewedUserId: z.string().min(1),
  projectId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  feedback: z.string().trim().min(10, 'Feedback must be at least 10 characters').max(1500),
});

const recalculateUserRating = async (userId) => {
  const user = await User.findById(userId).select('role');
  if (!user) return;

  const stats = await Review.aggregate([
    { $match: { reviewedUser: new mongoose.Types.ObjectId(userId), isHidden: false } },
    {
      $group: {
        _id: '$reviewedUser',
        avg: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const averageRating = stats[0] ? Math.round(stats[0].avg * 10) / 10 : 0;
  const totalReviews = stats[0] ? stats[0].count : 0;

  if (user.role === 'STUDENT') {
    await StudentProfile.findOneAndUpdate({ user: userId }, { averageRating, totalReviews });
  } else if (user.role === 'ORGANIZATION') {
    await OrganizationProfile.findOneAndUpdate({ user: userId }, { averageRating, totalReviews });
  }
};

exports.createReview = asyncHandler(async (req, res) => {
  const { reviewedUserId, projectId, rating, feedback } = createReviewSchema.parse(req.body);

  if (
    !mongoose.Types.ObjectId.isValid(reviewedUserId) ||
    !mongoose.Types.ObjectId.isValid(projectId)
  ) {
    throw new ApiError(400, 'Invalid user or project identifier.');
  }

  if (req.user._id.toString() === reviewedUserId) {
    throw new ApiError(400, 'You cannot review yourself.');
  }

  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  if (project.status !== 'COMPLETED') {
    throw new ApiError(400, 'Reviews can only be submitted after project completion.');
  }

  const workspace = await ProjectWorkspace.findOne({ project: project._id });
  const participantIds = new Set([project.owner.toString()]);
  if (workspace) {
    workspace.members.forEach((m) => participantIds.add(m.user.toString()));
  }

  if (
    !participantIds.has(req.user._id.toString()) ||
    !participantIds.has(reviewedUserId)
  ) {
    throw new ApiError(
      403,
      'Only participants who collaborated on this completed project can review each other.'
    );
  }

  const existing = await Review.findOne({
    reviewer: req.user._id,
    reviewedUser: reviewedUserId,
    project: project._id,
  });
  if (existing) {
    throw new ApiError(409, 'You have already submitted a review for this participant on this project.');
  }

  const review = await Review.create({
    reviewer: req.user._id,
    reviewedUser: reviewedUserId,
    project: project._id,
    rating,
    feedback,
  });

  await recalculateUserRating(reviewedUserId);
  await syncStudentGamification(reviewedUserId);

  await createNotification({
    recipient: reviewedUserId,
    sender: req.user._id,
    type: 'NEW_REVIEW',
    title: 'New Review Received',
    message: `${req.user.name} left a ${rating}/5 review for "${project.title}".`,
    link: '/notifications',
    relatedEntity: { model: 'Review', id: review._id },
  });

  return sendSuccess(res, 201, 'Review submitted successfully', { review });
});

exports.getReviewsForUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new ApiError(400, 'Invalid user identifier.');
  }

  const reviews = await Review.find({ reviewedUser: userId, isHidden: false })
    .populate('reviewer', 'name role')
    .populate('project', 'title category')
    .sort({ createdAt: -1 });

  return sendSuccess(res, 200, 'Reviews retrieved', { reviews });
});

exports.reportReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid review identifier.');
  }

  const review = await Review.findById(id);
  if (!review) {
    throw new ApiError(404, 'Review not found.');
  }

  review.isReported = true;
  await review.save();

  const report = await Report.create({
    reporter: req.user._id,
    targetType: 'REVIEW',
    targetId: review._id,
    reason: req.body.reason || 'Inappropriate review content',
    details: req.body.details || '',
  });

  return sendSuccess(res, 201, 'Review reported to administrators', { report });
});
