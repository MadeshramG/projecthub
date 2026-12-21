const mongoose = require('mongoose');
const { z } = require('zod');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const OrganizationProfile = require('../models/OrganizationProfile');
const Project = require('../models/Project');
const Application = require('../models/Application');
const Report = require('../models/Report');
const Review = require('../models/Review');
const VerificationRequest = require('../models/VerificationRequest');
const ActivityLog = require('../models/ActivityLog');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');

const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.getOverview = asyncHandler(async (_req, res) => {
  const [
    totalStudents,
    totalOrganizations,
    verifiedOrganizations,
    totalProjects,
    activeProjects,
    completedProjects,
    pendingApplications,
    openReports,
    pendingVerifications,
    recentLogs,
  ] = await Promise.all([
    User.countDocuments({ role: 'STUDENT' }),
    User.countDocuments({ role: 'ORGANIZATION' }),
    OrganizationProfile.countDocuments({ isVerified: true }),
    Project.countDocuments({ status: { $ne: 'REMOVED' } }),
    Project.countDocuments({ status: { $in: ['OPEN', 'IN_PROGRESS'] } }),
    Project.countDocuments({ status: 'COMPLETED' }),
    Application.countDocuments({ status: { $in: ['PENDING', 'UNDER_REVIEW'] } }),
    Report.countDocuments({ status: { $in: ['PENDING', 'INVESTIGATING'] } }),
    VerificationRequest.countDocuments({ status: 'PENDING' }),
    ActivityLog.find()
      .populate('actor', 'name email role')
      .sort({ createdAt: -1 })
      .limit(15),
  ]);

  return sendSuccess(res, 200, 'Admin overview retrieved', {
    stats: {
      totalStudents,
      totalOrganizations,
      verifiedOrganizations,
      totalProjects,
      activeProjects,
      completedProjects,
      pendingApplications,
      reportedContent: openReports,
      pendingVerifications,
    },
    recentLogs,
  });
});

exports.listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20, 100);
  const { search, role, status } = req.query;

  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    'Users retrieved',
    { users },
    buildPaginationMeta({ page, limit, total })
  );
});

exports.getUserDetail = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid user identifier.');
  }

  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'User not found.');

  let profile = null;
  if (user.role === 'STUDENT') {
    profile = await StudentProfile.findOne({ user: user._id });
  } else if (user.role === 'ORGANIZATION') {
    profile = await OrganizationProfile.findOne({ user: user._id });
  }

  return sendSuccess(res, 200, 'User details retrieved', { user, profile });
});

exports.suspendUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const reason = (req.body.reason || 'Policy violation').trim();

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid user identifier.');
  }

  const user = await User.findById(id).select('+refreshTokenHashes');
  if (!user) throw new ApiError(404, 'User not found.');
  if (user.role === 'ADMIN') {
    throw new ApiError(400, 'Administrator accounts cannot be suspended here.');
  }

  user.status = 'SUSPENDED';
  user.suspendedReason = reason;
  user.suspendedAt = new Date();
  user.suspendedBy = req.user._id;
  user.refreshTokenHashes = [];
  await user.save();

  await createNotification({
    recipient: user._id,
    sender: req.user._id,
    type: 'ACCOUNT_UPDATE',
    title: 'Account Suspended',
    message: `Your ProjectHub account has been suspended. Reason: ${reason}`,
    link: '/contact',
  });

  await logActivity({
    actor: req.user._id,
    action: 'ADMIN_SUSPENDED_USER',
    entityType: 'User',
    entityId: user._id,
    metadata: { reason },
    req,
  });

  return sendSuccess(res, 200, 'User account suspended', { user: user.toJSON() });
});

exports.reactivateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid user identifier.');
  }

  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'User not found.');

  user.status = 'ACTIVE';
  user.suspendedReason = '';
  user.suspendedAt = null;
  user.suspendedBy = null;
  await user.save();

  await createNotification({
    recipient: user._id,
    sender: req.user._id,
    type: 'ACCOUNT_UPDATE',
    title: 'Account Reactivated',
    message: 'Your ProjectHub account has been reactivated. You can now access all features.',
    link: '/',
  });

  await logActivity({
    actor: req.user._id,
    action: 'ADMIN_REACTIVATED_USER',
    entityType: 'User',
    entityId: user._id,
    req,
  });

  return sendSuccess(res, 200, 'User account reactivated', { user: user.toJSON() });
});

exports.listOrganizations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20, 100);
  const { verificationStatus, search } = req.query;

  const filter = {};
  if (verificationStatus) filter.verificationStatus = verificationStatus;
  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ organizationName: regex }, { officialEmail: regex }];
  }

  const [organizations, total] = await Promise.all([
    OrganizationProfile.find(filter)
      .populate('user', 'name email status createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    OrganizationProfile.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    'Organizations retrieved',
    { organizations },
    buildPaginationMeta({ page, limit, total })
  );
});

exports.listVerificationRequests = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = status ? { status } : {};

  const requests = await VerificationRequest.find(filter)
    .populate('organization')
    .populate('user', 'name email status')
    .populate('reviewedBy', 'name')
    .sort({ createdAt: -1 });

  return sendSuccess(res, 200, 'Verification requests retrieved', { requests });
});

const reviewVerificationSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  reviewNotes: z.string().trim().max(1000).optional().default(''),
});

exports.reviewVerificationRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { decision, reviewNotes } = reviewVerificationSchema.parse(req.body);

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid verification request identifier.');
  }

  const requestDoc = await VerificationRequest.findById(id);
  if (!requestDoc) {
    throw new ApiError(404, 'Verification request not found.');
  }

  requestDoc.status = decision;
  requestDoc.reviewNotes = reviewNotes;
  requestDoc.reviewedBy = req.user._id;
  requestDoc.reviewedAt = new Date();
  await requestDoc.save();

  const org = await OrganizationProfile.findById(requestDoc.organization);
  if (org) {
    org.isVerified = decision === 'APPROVED';
    org.verificationStatus = decision;
    org.verifiedAt = decision === 'APPROVED' ? new Date() : null;
    await org.save();
  }

  await createNotification({
    recipient: requestDoc.user,
    sender: req.user._id,
    type: 'VERIFICATION_UPDATE',
    title:
      decision === 'APPROVED' ? 'Organization Verified!' : 'Verification Request Update',
    message:
      decision === 'APPROVED'
        ? 'Your organization has been verified by ProjectHub administrators. Your verified badge is now live.'
        : `Your verification request was declined.${reviewNotes ? ` Notes: ${reviewNotes}` : ''}`,
    link: '/organization/profile',
    sendTransactionalEmail: true,
  });

  await logActivity({
    actor: req.user._id,
    action: `ADMIN_VERIFICATION_${decision}`,
    entityType: 'VerificationRequest',
    entityId: requestDoc._id,
    req,
  });

  return sendSuccess(res, 200, `Verification request ${decision.toLowerCase()}`, {
    verificationRequest: requestDoc,
    organization: org,
  });
});

exports.listAllProjects = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20, 100);
  const { status, visibility, search } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (visibility) filter.visibility = visibility;
  if (search) {
    filter.title = new RegExp(escapeRegex(search.trim()), 'i');
  }

  const [projects, total] = await Promise.all([
    Project.find(filter)
      .populate('owner', 'name email role status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Project.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    'Admin projects retrieved',
    { projects },
    buildPaginationMeta({ page, limit, total })
  );
});

exports.updateProjectModeration = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { visibility, status } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid project identifier.');
  }

  const project = await Project.findById(id);
  if (!project) throw new ApiError(404, 'Project not found.');

  if (visibility && ['PUBLIC', 'HIDDEN'].includes(visibility)) {
    project.visibility = visibility;
  }
  if (status && ['OPEN', 'PAUSED', 'CLOSED', 'REMOVED'].includes(status)) {
    project.status = status;
  }
  await project.save();

  await logActivity({
    actor: req.user._id,
    action: 'ADMIN_MODERATED_PROJECT',
    entityType: 'Project',
    entityId: project._id,
    metadata: { visibility: project.visibility, status: project.status },
    req,
  });

  return sendSuccess(res, 200, 'Project moderation updated', { project });
});

exports.listReports = asyncHandler(async (req, res) => {
  const { status, targetType } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (targetType) filter.targetType = targetType;

  const reports = await Report.find(filter)
    .populate('reporter', 'name email role')
    .populate('handledBy', 'name')
    .sort({ createdAt: -1 });

  return sendSuccess(res, 200, 'Reports retrieved', { reports });
});

const resolveReportSchema = z.object({
  status: z.enum(['INVESTIGATING', 'RESOLVED', 'DISMISSED']),
  adminActionNotes: z.string().trim().max(1500).optional().default(''),
  hideTarget: z.boolean().optional().default(false),
});

exports.handleReport = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, adminActionNotes, hideTarget } = resolveReportSchema.parse(req.body);

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid report identifier.');
  }

  const report = await Report.findById(id);
  if (!report) throw new ApiError(404, 'Report not found.');

  report.status = status;
  report.adminActionNotes = adminActionNotes;
  report.handledBy = req.user._id;
  if (status === 'RESOLVED' || status === 'DISMISSED') {
    report.resolvedAt = new Date();
  }
  await report.save();

  if (hideTarget) {
    if (report.targetType === 'PROJECT') {
      await Project.findByIdAndUpdate(report.targetId, { visibility: 'HIDDEN', status: 'REMOVED' });
    } else if (report.targetType === 'REVIEW') {
      await Review.findByIdAndUpdate(report.targetId, { isHidden: true });
    } else if (report.targetType === 'USER') {
      await User.findByIdAndUpdate(report.targetId, {
        status: 'SUSPENDED',
        suspendedReason: adminActionNotes || report.reason,
        suspendedAt: new Date(),
        suspendedBy: req.user._id,
      });
    }
  }

  await logActivity({
    actor: req.user._id,
    action: `ADMIN_REPORT_${status}`,
    entityType: 'Report',
    entityId: report._id,
    metadata: { hideTarget },
    req,
  });

  return sendSuccess(res, 200, 'Report updated', { report });
});

exports.getActivityLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 30, 100);
  const [logs, total] = await Promise.all([
    ActivityLog.find()
      .populate('actor', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    ActivityLog.countDocuments(),
  ]);

  return sendSuccess(
    res,
    200,
    'Activity logs retrieved',
    { logs },
    buildPaginationMeta({ page, limit, total })
  );
});
