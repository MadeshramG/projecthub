const mongoose = require('mongoose');
const User = require('../models/User');
const OrganizationProfile = require('../models/OrganizationProfile');
const Project = require('../models/Project');
const VerificationRequest = require('../models/VerificationRequest');
const Review = require('../models/Review');
const TalentShortlist = require('../models/TalentShortlist');
const StudentProfile = require('../models/StudentProfile');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { persistUploadedFile, persistMultipleFiles } = require('../services/storageService');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');

const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.getMyOrganization = asyncHandler(async (req, res) => {
  const profile = await OrganizationProfile.findOne({ user: req.user._id });
  if (!profile) {
    throw new ApiError(404, 'Organization profile not found.');
  }

  const [publishedProjects, ongoingCount, completedCount, latestVerification] = await Promise.all([
    Project.find({ owner: req.user._id, status: { $ne: 'REMOVED' } })
      .sort({ createdAt: -1 })
      .limit(10),
    Project.countDocuments({ owner: req.user._id, status: { $in: ['OPEN', 'IN_PROGRESS'] } }),
    Project.countDocuments({ owner: req.user._id, status: 'COMPLETED' }),
    VerificationRequest.findOne({ organization: profile._id }).sort({ createdAt: -1 }),
  ]);

  return sendSuccess(res, 200, 'Organization profile retrieved', {
    profile,
    stats: {
      publishedCount: publishedProjects.length,
      ongoingCount,
      completedCount,
    },
    publishedProjects,
    latestVerification,
  });
});

exports.updateMyOrganization = asyncHandler(async (req, res) => {
  const profile = await OrganizationProfile.findOne({ user: req.user._id });
  if (!profile) {
    throw new ApiError(404, 'Organization profile not found.');
  }

  const updatable = [
    'organizationName',
    'description',
    'industry',
    'organizationType',
    'website',
    'location',
    'contactPerson',
    'contactNumber',
    'socialLinks',
  ];

  for (const field of updatable) {
    if (req.body[field] !== undefined) {
      profile[field] = req.body[field];
    }
  }

  await profile.save();

  if (req.body.organizationName && req.body.organizationName !== req.user.name) {
    await User.findByIdAndUpdate(req.user._id, { name: req.body.organizationName });
  }

  await logActivity({
    actor: req.user._id,
    action: 'ORGANIZATION_PROFILE_UPDATED',
    entityType: 'OrganizationProfile',
    entityId: profile._id,
    req,
  });

  return sendSuccess(res, 200, 'Organization profile updated successfully', { profile });
});

exports.uploadLogo = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select a logo image to upload.');
  }

  const profile = await OrganizationProfile.findOne({ user: req.user._id });
  if (!profile) {
    throw new ApiError(404, 'Organization profile not found.');
  }

  const uploaded = await persistUploadedFile(req.file, 'logos');
  profile.logo = {
    url: uploaded.url,
    publicId: uploaded.publicId,
    storageType: uploaded.storageType,
  };
  await profile.save();

  return sendSuccess(res, 200, 'Organization logo uploaded successfully', {
    logo: profile.logo,
  });
});

exports.requestVerification = asyncHandler(async (req, res) => {
  const profile = await OrganizationProfile.findOne({ user: req.user._id });
  if (!profile) {
    throw new ApiError(404, 'Organization profile not found.');
  }

  if (profile.isVerified) {
    throw new ApiError(400, 'Your organization is already verified.');
  }

  const pending = await VerificationRequest.findOne({
    organization: profile._id,
    status: 'PENDING',
  });
  if (pending) {
    throw new ApiError(409, 'A verification request is already pending administrator review.');
  }

  const documents = req.files?.length
    ? await persistMultipleFiles(req.files, 'verification')
    : [];

  const requestDoc = await VerificationRequest.create({
    organization: profile._id,
    user: req.user._id,
    registrationNumber: req.body.registrationNumber || '',
    supportingNotes: req.body.supportingNotes || '',
    documents: documents.map((d) => ({
      name: d.name,
      url: d.url,
      publicId: d.publicId,
      storageType: d.storageType,
    })),
    status: 'PENDING',
  });

  profile.verificationStatus = 'PENDING';
  await profile.save();

  await logActivity({
    actor: req.user._id,
    action: 'VERIFICATION_REQUESTED',
    entityType: 'VerificationRequest',
    entityId: requestDoc._id,
    req,
  });

  return sendSuccess(res, 201, 'Verification request submitted for administrator review', {
    verificationRequest: requestDoc,
    verificationStatus: profile.verificationStatus,
  });
});

exports.listOrganizations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 12, 50);
  const { search, type, verified } = req.query;

  const activeUsers = await User.find({ role: 'ORGANIZATION', status: 'ACTIVE' }).select('_id');
  const filter = {
    user: { $in: activeUsers.map((u) => u._id) },
  };

  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ organizationName: regex }, { industry: regex }, { location: regex }];
  }
  if (type) {
    filter.organizationType = type;
  }
  if (verified === 'true') {
    filter.isVerified = true;
  }

  const [organizations, total] = await Promise.all([
    OrganizationProfile.find(filter)
      .sort({ isVerified: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    OrganizationProfile.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    'Organizations retrieved successfully',
    { organizations },
    buildPaginationMeta({ page, limit, total })
  );
});

exports.getOrganizationById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid organization identifier.');
  }

  const profile = await OrganizationProfile.findOne({
    $or: [{ user: id }, { _id: id }],
  }).populate('user', 'name role status createdAt');

  if (!profile || !profile.user || profile.user.status !== 'ACTIVE') {
    throw new ApiError(404, 'Organization profile not found.');
  }

  const [projects, completedProjects, reviews] = await Promise.all([
    Project.find({
      owner: profile.user._id,
      visibility: 'PUBLIC',
      status: { $nin: ['DRAFT', 'REMOVED'] },
    }).sort({ createdAt: -1 }),
    Project.find({
      owner: profile.user._id,
      status: 'COMPLETED',
    }).sort({ updatedAt: -1 }),
    Review.find({ reviewedUser: profile.user._id, isHidden: false })
      .populate('reviewer', 'name role')
      .populate('project', 'title')
      .sort({ createdAt: -1 }),
  ]);

  return sendSuccess(res, 200, 'Organization profile retrieved', {
    profile,
    projects,
    completedProjects,
    reviews,
  });
});

exports.getMyShortlist = asyncHandler(async (req, res) => {
  const entries = await TalentShortlist.find({ organizationUser: req.user._id })
    .populate('studentUser', 'name email status')
    .populate('invitedProject', 'title status')
    .sort({ createdAt: -1 });

  const studentIds = entries.map((e) => e.studentUser?._id).filter(Boolean);
  const profiles = await StudentProfile.find({ user: { $in: studentIds } });
  const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));

  return sendSuccess(res, 200, 'Talent shortlist retrieved', {
    shortlist: entries.map((e) => ({
      ...e.toObject(),
      studentProfile: profileMap.get(e.studentUser?._id?.toString()) || null,
    })),
  });
});

exports.toggleShortlistStudent = asyncHandler(async (req, res) => {
  const { studentUserId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(studentUserId)) {
    throw new ApiError(400, 'Invalid student identifier.');
  }

  const student = await User.findOne({ _id: studentUserId, role: 'STUDENT', status: 'ACTIVE' });
  if (!student) {
    throw new ApiError(404, 'Student not found.');
  }

  const existing = await TalentShortlist.findOne({
    organizationUser: req.user._id,
    studentUser: student._id,
  });

  if (existing) {
    await TalentShortlist.deleteOne({ _id: existing._id });
    return sendSuccess(res, 200, 'Removed from talent shortlist', { shortlisted: false });
  }

  const created = await TalentShortlist.create({
    organizationUser: req.user._id,
    studentUser: student._id,
    note: req.body?.note || '',
  });

  return sendSuccess(res, 201, 'Student added to talent shortlist', {
    shortlisted: true,
    entry: created,
  });
});

exports.inviteShortlistedStudent = asyncHandler(async (req, res) => {
  const { studentUserId } = req.params;
  const { projectId, message } = req.body;

  if (!mongoose.Types.ObjectId.isValid(studentUserId) || !mongoose.Types.ObjectId.isValid(projectId)) {
    throw new ApiError(400, 'Invalid student or project identifier.');
  }

  const [student, project] = await Promise.all([
    User.findOne({ _id: studentUserId, role: 'STUDENT', status: 'ACTIVE' }),
    Project.findOne({ _id: projectId, owner: req.user._id, status: 'OPEN' }),
  ]);

  if (!student) throw new ApiError(404, 'Student not found.');
  if (!project) throw new ApiError(404, 'Open project not found under your organization.');

  await TalentShortlist.findOneAndUpdate(
    { organizationUser: req.user._id, studentUser: student._id },
    {
      organizationUser: req.user._id,
      studentUser: student._id,
      invitedProject: project._id,
      invitedAt: new Date(),
    },
    { upsert: true, new: true }
  );

  await createNotification({
    recipient: student._id,
    sender: req.user._id,
    type: 'NEW_PROJECT',
    title: 'Direct Project Invitation',
    message: `${req.user.name} invited you to apply for "${project.title}".${
      message ? ` Note: ${message}` : ''
    }`,
    link: `/projects/${project._id}`,
    relatedEntity: { model: 'Project', id: project._id },
  });

  return sendSuccess(res, 200, `Invitation sent to ${student.name}`, {});
});
