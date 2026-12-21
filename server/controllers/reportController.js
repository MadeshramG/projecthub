const mongoose = require('mongoose');
const { z } = require('zod');
const Report = require('../models/Report');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const createReportSchema = z.object({
  targetType: z.enum(['PROJECT', 'USER', 'REVIEW']),
  targetId: z.string().min(1),
  reason: z.string().trim().min(5, 'Please specify a clear reason').max(300),
  details: z.string().trim().max(2000).optional().default(''),
});

exports.createReport = asyncHandler(async (req, res) => {
  const { targetType, targetId, reason, details } = createReportSchema.parse(req.body);
  if (!mongoose.Types.ObjectId.isValid(targetId)) {
    throw new ApiError(400, 'Invalid target identifier.');
  }

  const existing = await Report.findOne({
    reporter: req.user._id,
    targetType,
    targetId,
    status: { $in: ['PENDING', 'INVESTIGATING'] },
  });
  if (existing) {
    throw new ApiError(409, 'You already have an open report for this item.');
  }

  const report = await Report.create({
    reporter: req.user._id,
    targetType,
    targetId,
    reason,
    details,
  });

  return sendSuccess(res, 201, 'Report submitted to administrators', { report });
});

exports.getMyReports = asyncHandler(async (req, res) => {
  const reports = await Report.find({ reporter: req.user._id }).sort({ createdAt: -1 });
  return sendSuccess(res, 200, 'Your reports retrieved', { reports });
});
