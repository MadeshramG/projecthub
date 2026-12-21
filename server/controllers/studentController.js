const mongoose = require('mongoose');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const ProjectWorkspace = require('../models/ProjectWorkspace');
const Submission = require('../models/Submission');
const Review = require('../models/Review');
const CompletionCertificate = require('../models/CompletionCertificate');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { persistUploadedFile } = require('../services/storageService');
const { normalizeSkill } = require('../services/recommendationService');
const { logActivity } = require('../services/activityService');
const { syncStudentGamification } = require('../services/gamificationService');

const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.getMyProfile = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({ user: req.user._id });
  if (!profile) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const [ongoingWorkspaces, approvedSubmissions, reviews] = await Promise.all([
    ProjectWorkspace.find({
      $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
      status: { $in: ['Not Started', 'In Progress', 'Under Review'] },
    })
      .populate('project', 'title category projectType status applicationDeadline banner')
      .sort({ updatedAt: -1 })
      .limit(10),
    Submission.find({
      $or: [{ submittedBy: req.user._id }, { teamMembers: req.user._id }],
      status: 'APPROVED',
    })
      .populate('project', 'title description category projectType requiredSkills duration banner')
      .sort({ reviewedAt: -1 }),
    Review.find({ reviewedUser: req.user._id, isHidden: false })
      .populate('reviewer', 'name role')
      .populate('project', 'title')
      .sort({ createdAt: -1 })
      .limit(20),
  ]);

  return sendSuccess(res, 200, 'Student profile retrieved', {
    profile,
    ongoingProjects: ongoingWorkspaces,
    completedProjects: approvedSubmissions,
    reviews,
  });
});

exports.updateMyProfile = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({ user: req.user._id });
  if (!profile) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const updatableFields = [
    'fullName',
    'collegeName',
    'department',
    'academicYear',
    'phoneNumber',
    'bio',
    'technicalSkills',
    'programmingLanguages',
    'frameworks',
    'toolsAndTechnologies',
    'githubUrl',
    'linkedinUrl',
    'portfolioUrl',
    'areasOfInterest',
    'previousExperience',
    'achievements',
    'certificates',
    'profileVisibility',
  ];

  for (const field of updatableFields) {
    if (req.body[field] !== undefined) {
      profile[field] = req.body[field];
    }
  }

  await profile.save();
  await syncStudentGamification(req.user._id);

  if (req.body.fullName && req.body.fullName !== req.user.name) {
    await User.findByIdAndUpdate(req.user._id, { name: req.body.fullName });
  }

  await logActivity({
    actor: req.user._id,
    action: 'STUDENT_PROFILE_UPDATED',
    entityType: 'StudentProfile',
    entityId: profile._id,
    req,
  });

  return sendSuccess(res, 200, 'Student profile updated successfully', { profile });
});

exports.uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select an image file to upload.');
  }

  const profile = await StudentProfile.findOne({ user: req.user._id });
  if (!profile) {
    throw new ApiError(404, 'Student profile not found.');
  }

  const uploaded = await persistUploadedFile(req.file, 'avatars');
  profile.profilePicture = {
    url: uploaded.url,
    publicId: uploaded.publicId,
    storageType: uploaded.storageType,
  };
  await profile.save();

  return sendSuccess(res, 200, 'Profile picture uploaded successfully', {
    profilePicture: profile.profilePicture,
    completionPercentage: profile.completionPercentage,
  });
});

exports.listStudents = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 12, 50);
  const { search, skill, department, college, complementary } = req.query;

  const activeUsers = await User.find({ role: 'STUDENT', status: 'ACTIVE' }).select('_id');
  const activeUserIds = activeUsers.map((u) => u._id);

  const filter = {
    user: { $in: activeUserIds },
  };

  if (!req.user || req.user.role !== 'ADMIN') {
    filter.profileVisibility = 'PUBLIC';
  }
  if (req.user) {
    filter.user.$ne = req.user._id;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { fullName: regex },
      { collegeName: regex },
      { department: regex },
      { technicalSkills: regex },
      { areasOfInterest: regex },
    ];
  }

  if (skill) {
    const skillRegex = new RegExp(escapeRegex(skill.trim()), 'i');
    filter.$and = filter.$and || [];
    filter.$and.push({
      $or: [
        { technicalSkills: skillRegex },
        { programmingLanguages: skillRegex },
        { frameworks: skillRegex },
        { toolsAndTechnologies: skillRegex },
      ],
    });
  }

  if (department) {
    filter.department = new RegExp(escapeRegex(department.trim()), 'i');
  }

  if (college) {
    filter.collegeName = new RegExp(escapeRegex(college.trim()), 'i');
  }

  const [profiles, total] = await Promise.all([
    StudentProfile.find(filter)
      .populate('user', 'name email role status')
      .sort({ completionPercentage: -1, updatedAt: -1 })
      .skip(skip)
      .limit(limit),
    StudentProfile.countDocuments(filter),
  ]);

  // Compute current active project participation counts
  const studentUserIds = profiles.map((p) => p.user?._id || p.user);
  const activeWorkspaces = await ProjectWorkspace.find({
    $or: [{ owner: { $in: studentUserIds } }, { 'members.user': { $in: studentUserIds } }],
    status: { $in: ['Not Started', 'In Progress', 'Under Review'] },
  }).select('owner members.user project');

  const participationMap = new Map();
  for (const ws of activeWorkspaces) {
    const participantIds = new Set([
      ws.owner.toString(),
      ...(ws.members || []).map((m) => m.user.toString()),
    ]);
    for (const uid of participantIds) {
      participationMap.set(uid, (participationMap.get(uid) || 0) + 1);
    }
  }

  // Complementary skill scoring if requested by a student
  let viewerSkills = new Set();
  if (req.user && req.user.role === 'STUDENT') {
    const myProfile = await StudentProfile.findOne({ user: req.user._id });
    if (myProfile) {
      [
        ...(myProfile.technicalSkills || []),
        ...(myProfile.programmingLanguages || []),
        ...(myProfile.frameworks || []),
      ].forEach((s) => {
        const norm = normalizeSkill(s);
        if (norm) viewerSkills.add(norm);
      });
    }
  }

  let items = profiles.map((p) => {
    const obj = p.toObject();
    const uid = (p.user?._id || p.user).toString();
    const allSkills = [
      ...(p.technicalSkills || []),
      ...(p.programmingLanguages || []),
      ...(p.frameworks || []),
    ];
    const uniqueSkills = [];
    const seen = new Set();
    for (const s of allSkills) {
      const norm = normalizeSkill(s);
      if (norm && !seen.has(norm)) {
        seen.add(norm);
        uniqueSkills.push(s);
      }
    }
    const complementarySkills = uniqueSkills.filter((s) => !viewerSkills.has(normalizeSkill(s)));

    return {
      ...obj,
      activeProjectsCount: participationMap.get(uid) || 0,
      complementarySkillsCount: complementarySkills.length,
      complementarySkills: complementarySkills.slice(0, 5),
    };
  });

  if (complementary === 'true' && viewerSkills.size > 0) {
    items.sort((a, b) => b.complementarySkillsCount - a.complementarySkillsCount);
  }

  return sendSuccess(
    res,
    200,
    'Students retrieved successfully',
    { students: items },
    buildPaginationMeta({ page, limit, total })
  );
});

exports.getStudentById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid student identifier.');
  }

  const profile = await StudentProfile.findOne({
    $or: [{ user: id }, { _id: id }],
  }).populate('user', 'name email role status createdAt');

  if (!profile || !profile.user || profile.user.status !== 'ACTIVE') {
    throw new ApiError(404, 'Student profile not found.');
  }

  const isOwnerOrAdmin =
    req.user &&
    (req.user._id.equals(profile.user._id) || req.user.role === 'ADMIN');

  if (profile.profileVisibility === 'PRIVATE' && !isOwnerOrAdmin) {
    throw new ApiError(403, 'This student profile is set to private.');
  }

  const [approvedSubmissions, reviews] = await Promise.all([
    Submission.find({
      $or: [{ submittedBy: profile.user._id }, { teamMembers: profile.user._id }],
      status: 'APPROVED',
    })
      .populate('project', 'title description category projectType requiredSkills duration banner')
      .sort({ reviewedAt: -1 }),
    Review.find({ reviewedUser: profile.user._id, isHidden: false })
      .populate('reviewer', 'name role')
      .populate('project', 'title')
      .sort({ createdAt: -1 }),
  ]);

  return sendSuccess(res, 200, 'Student profile retrieved', {
    profile,
    completedProjects: approvedSubmissions,
    reviews,
  });
});

exports.getPublicPortfolio = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const query = mongoose.Types.ObjectId.isValid(slug)
    ? { $or: [{ portfolioSlug: slug.toLowerCase() }, { user: slug }] }
    : { portfolioSlug: slug.toLowerCase() };

  const profile = await StudentProfile.findOne(query).populate(
    'user',
    'name role status createdAt'
  );

  if (!profile || !profile.user || profile.user.status !== 'ACTIVE') {
    throw new ApiError(404, 'Student portfolio not found.');
  }

  const isOwnerOrAdmin =
    req.user &&
    (req.user._id.equals(profile.user._id) || req.user.role === 'ADMIN');

  if (profile.profileVisibility === 'PRIVATE' && !isOwnerOrAdmin) {
    throw new ApiError(403, 'This portfolio is currently private.');
  }

  const [approvedSubmissions, reviews, issuedCertificates] = await Promise.all([
    Submission.find({
      $or: [{ submittedBy: profile.user._id }, { teamMembers: profile.user._id }],
      status: 'APPROVED',
    })
      .populate(
        'project',
        'title description category projectType requiredSkills duration banner owner ownerRole'
      )
      .sort({ reviewedAt: -1 }),
    Review.find({ reviewedUser: profile.user._id, isHidden: false })
      .populate('reviewer', 'name role')
      .populate('project', 'title')
      .sort({ createdAt: -1 }),
    CompletionCertificate.find({ student: profile.user._id }).sort({ issuedAt: -1 }),
  ]);

  return sendSuccess(res, 200, 'Public portfolio retrieved', {
    portfolio: {
      fullName: profile.fullName,
      collegeName: profile.collegeName,
      department: profile.department,
      academicYear: profile.academicYear,
      bio: profile.bio,
      profilePicture: profile.profilePicture,
      technicalSkills: profile.technicalSkills,
      programmingLanguages: profile.programmingLanguages,
      frameworks: profile.frameworks,
      toolsAndTechnologies: profile.toolsAndTechnologies,
      githubUrl: profile.githubUrl,
      linkedinUrl: profile.linkedinUrl,
      portfolioUrl: profile.portfolioUrl,
      areasOfInterest: profile.areasOfInterest,
      previousExperience: profile.previousExperience,
      achievements: profile.achievements,
      certificates: profile.certificates,
      portfolioSlug: profile.portfolioSlug,
      averageRating: profile.averageRating,
      totalReviews: profile.totalReviews,
      points: profile.points || 0,
      badges: profile.badges || [],
      userId: profile.user._id,
    },
    completedProjects: approvedSubmissions,
    reviews,
    issuedCertificates,
  });
});

exports.getLeaderboard = asyncHandler(async (_req, res) => {
  const activeUsers = await User.find({ role: 'STUDENT', status: 'ACTIVE' }).select('_id');
  const activeIds = activeUsers.map((u) => u._id);

  const topStudents = await StudentProfile.find({
    user: { $in: activeIds },
    profileVisibility: 'PUBLIC',
  })
    .select(
      'user fullName collegeName department academicYear profilePicture portfolioSlug points badges averageRating totalReviews technicalSkills'
    )
    .sort({ points: -1, averageRating: -1, completionPercentage: -1 })
    .limit(25);

  const collegeMap = new Map();
  for (const s of topStudents) {
    if (!s.collegeName) continue;
    const entry = collegeMap.get(s.collegeName) || {
      collegeName: s.collegeName,
      totalPoints: 0,
      buildersCount: 0,
    };
    entry.totalPoints += s.points || 0;
    entry.buildersCount += 1;
    collegeMap.set(s.collegeName, entry);
  }

  const topColleges = Array.from(collegeMap.values())
    .sort((a, b) => b.totalPoints - a.totalPoints)
    .slice(0, 10);

  return sendSuccess(res, 200, 'Leaderboard retrieved', {
    topStudents,
    topColleges,
  });
});
