const mongoose = require('mongoose');
const Project = require('../models/Project');
const ProjectWorkspace = require('../models/ProjectWorkspace');
const Application = require('../models/Application');
const StudentProfile = require('../models/StudentProfile');
const OrganizationProfile = require('../models/OrganizationProfile');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { persistUploadedFile } = require('../services/storageService');
const { computeSkillMatch } = require('../services/recommendationService');
const { logActivity } = require('../services/activityService');

const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeObjectives = (objectives) => {
  if (!objectives) return [];
  if (Array.isArray(objectives)) return objectives.map((o) => o.trim()).filter(Boolean);
  return String(objectives)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
};

const hydrateProjectOwners = async (projects = []) => {
  if (!projects.length) return [];
  const studentOwnerIds = [];
  const orgOwnerIds = [];

  for (const p of projects) {
    const ownerId = p.owner?._id || p.owner;
    if (p.ownerRole === 'STUDENT') studentOwnerIds.push(ownerId);
    else if (p.ownerRole === 'ORGANIZATION') orgOwnerIds.push(ownerId);
  }

  const [studentProfiles, orgProfiles] = await Promise.all([
    studentOwnerIds.length
      ? StudentProfile.find({ user: { $in: studentOwnerIds } }).select(
          'user fullName collegeName department profilePicture portfolioSlug'
        )
      : [],
    orgOwnerIds.length
      ? OrganizationProfile.find({ user: { $in: orgOwnerIds } }).select(
          'user organizationName organizationType logo isVerified location'
        )
      : [],
  ]);

  const studentMap = new Map(studentProfiles.map((sp) => [sp.user.toString(), sp]));
  const orgMap = new Map(orgProfiles.map((op) => [op.user.toString(), op]));

  return projects.map((p) => {
    const obj = typeof p.toObject === 'function' ? p.toObject() : { ...p };
    const ownerId = (p.owner?._id || p.owner).toString();
    const ownerProfile =
      p.ownerRole === 'ORGANIZATION' ? orgMap.get(ownerId) || null : studentMap.get(ownerId) || null;
    return {
      ...obj,
      ownerProfile,
    };
  });
};

exports.getPublicStats = asyncHandler(async (_req, res) => {
  const [
    totalProjects,
    activeProjects,
    completedProjects,
    totalStudents,
    totalOrganizations,
    verifiedOrganizations,
    totalApplications,
    categoryAgg,
  ] = await Promise.all([
    Project.countDocuments({ visibility: 'PUBLIC', status: { $nin: ['DRAFT', 'REMOVED'] } }),
    Project.countDocuments({ visibility: 'PUBLIC', status: { $in: ['OPEN', 'IN_PROGRESS'] } }),
    Project.countDocuments({ status: 'COMPLETED' }),
    User.countDocuments({ role: 'STUDENT', status: 'ACTIVE' }),
    User.countDocuments({ role: 'ORGANIZATION', status: 'ACTIVE' }),
    OrganizationProfile.countDocuments({ isVerified: true }),
    Application.countDocuments(),
    Project.aggregate([
      { $match: { visibility: 'PUBLIC', status: { $nin: ['DRAFT', 'REMOVED'] } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  return sendSuccess(res, 200, 'Platform statistics retrieved', {
    totalProjects,
    activeProjects,
    completedProjects,
    totalStudents,
    totalOrganizations,
    verifiedOrganizations,
    totalApplications,
    categories: categoryAgg.map((c) => ({ category: c._id, count: c.count })),
  });
});

exports.getProjects = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 12, 50);
  const {
    search,
    category,
    projectType,
    skill,
    duration,
    participationType,
    workMode,
    status,
    ownerRole,
    sort = 'newest',
  } = req.query;

  const filter = {
    visibility: 'PUBLIC',
  };

  if (status && status !== 'ALL') {
    filter.status = status;
  } else {
    filter.status = { $in: ['OPEN', 'IN_PROGRESS', 'PAUSED', 'COMPLETED'] };
  }

  if (category) filter.category = category;
  if (projectType) filter.projectType = projectType;
  if (participationType) filter.participationType = participationType;
  if (workMode) filter.workMode = workMode;
  if (ownerRole) filter.ownerRole = ownerRole;

  if (duration) {
    filter.duration = new RegExp(escapeRegex(duration.trim()), 'i');
  }

  if (skill) {
    const skills = skill
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (skills.length > 0) {
      filter.requiredSkills = {
        $in: skills.map((s) => new RegExp(escapeRegex(s), 'i')),
      };
    }
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { requiredSkills: regex }];
  }

  let sortObj = { createdAt: -1 };
  if (sort === 'popularity') {
    sortObj = { applicantsCount: -1, bookmarksCount: -1, viewsCount: -1, createdAt: -1 };
  } else if (sort === 'deadline') {
    sortObj = { applicationDeadline: 1, createdAt: -1 };
  }

  const [projects, total] = await Promise.all([
    Project.find(filter)
      .populate('owner', 'name role')
      .sort(sortObj)
      .skip(skip)
      .limit(limit),
    Project.countDocuments(filter),
  ]);

  const hydrated = await hydrateProjectOwners(projects);
  const viewerId = req.user?._id?.toString();

  const items = hydrated.map((proj) => ({
    ...proj,
    isBookmarked: viewerId
      ? (proj.bookmarks || []).some((id) => id.toString() === viewerId)
      : false,
  }));

  return sendSuccess(
    res,
    200,
    'Projects retrieved successfully',
    { projects: items },
    buildPaginationMeta({ page, limit, total })
  );
});

exports.getProjectById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid project identifier.');
  }

  const project = await Project.findById(id).populate('owner', 'name email role status');
  if (!project || project.status === 'REMOVED') {
    throw new ApiError(404, 'Project not found.');
  }

  const isOwnerOrAdmin =
    req.user &&
    (req.user._id.equals(project.owner._id) || req.user.role === 'ADMIN');

  if ((project.visibility === 'HIDDEN' || project.status === 'DRAFT') && !isOwnerOrAdmin) {
    throw new ApiError(403, 'You do not have access to view this project.');
  }

  // Increment view counter cleanly
  await Project.findByIdAndUpdate(project._id, { $inc: { viewsCount: 1 } });

  const [hydrated] = await hydrateProjectOwners([project]);
  let myApplication = null;
  let isBookmarked = false;

  if (req.user) {
    const uid = req.user._id.toString();
    isBookmarked = (project.bookmarks || []).some((b) => b.toString() === uid);
    if (req.user.role === 'STUDENT') {
      myApplication = await Application.findOne({
        project: project._id,
        applicant: req.user._id,
        status: { $ne: 'WITHDRAWN' },
      });
    }
  }

  return sendSuccess(res, 200, 'Project details retrieved', {
    project: {
      ...hydrated,
      viewsCount: (hydrated.viewsCount || 0) + 1,
      isBookmarked,
    },
    myApplication,
  });
});

exports.createProject = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    objectives,
    category,
    projectType,
    requiredSkills,
    experienceLevel,
    duration,
    applicationDeadline,
    requiredTeamSize,
    participationType,
    workMode,
    location,
    status,
    githubRepoUrl,
    screeningQuestions,
  } = req.body;

  const deadlineDate = new Date(applicationDeadline);
  if (Number.isNaN(deadlineDate.getTime()) || deadlineDate < new Date(Date.now() - 86400000)) {
    throw new ApiError(400, 'Application deadline must be a valid upcoming date.');
  }

  const project = await Project.create({
    owner: req.user._id,
    ownerRole: req.user.role,
    title,
    description,
    objectives: normalizeObjectives(objectives),
    category,
    projectType,
    requiredSkills: [...new Set(requiredSkills.map((s) => s.trim()).filter(Boolean))],
    experienceLevel,
    duration,
    applicationDeadline: deadlineDate,
    requiredTeamSize,
    availablePositions: requiredTeamSize,
    participationType,
    workMode,
    location: workMode === 'Remote' ? location || 'Remote' : location || 'On-site',
    status: status || 'OPEN',
    githubRepoUrl: githubRepoUrl || '',
    screeningQuestions: normalizeObjectives(screeningQuestions).slice(0, 5),
  });

  // Ensure a ProjectWorkspace exists for the project
  await ProjectWorkspace.create({
    project: project._id,
    owner: req.user._id,
    githubRepoUrl: githubRepoUrl || '',
    status: 'Not Started',
  });

  await logActivity({
    actor: req.user._id,
    action: 'PROJECT_CREATED',
    entityType: 'Project',
    entityId: project._id,
    metadata: { title: project.title, status: project.status },
    req,
  });

  return sendSuccess(res, 201, 'Project created successfully', { project });
});

exports.updateProject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid project identifier.');
  }

  const project = await Project.findById(id);
  if (!project || project.status === 'REMOVED') {
    throw new ApiError(404, 'Project not found.');
  }

  if (!req.user._id.equals(project.owner) && req.user.role !== 'ADMIN') {
    throw new ApiError(403, 'Only the project owner or an administrator can modify this project.');
  }

  if (
    req.body.requiredTeamSize !== undefined &&
    req.body.requiredTeamSize < project.acceptedCount
  ) {
    throw new ApiError(
      400,
      `Team size cannot be less than currently accepted members (${project.acceptedCount}).`
    );
  }

  const fields = [
    'title',
    'description',
    'category',
    'projectType',
    'requiredSkills',
    'experienceLevel',
    'duration',
    'applicationDeadline',
    'requiredTeamSize',
    'participationType',
    'workMode',
    'location',
    'status',
    'githubRepoUrl',
  ];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      project[field] = req.body[field];
    }
  }
  if (req.body.objectives !== undefined) {
    project.objectives = normalizeObjectives(req.body.objectives);
  }
  if (req.body.screeningQuestions !== undefined) {
    project.screeningQuestions = normalizeObjectives(req.body.screeningQuestions).slice(0, 5);
  }

  await project.save();

  if (req.body.githubRepoUrl !== undefined) {
    await ProjectWorkspace.findOneAndUpdate(
      { project: project._id },
      { githubRepoUrl: req.body.githubRepoUrl }
    );
  }

  await logActivity({
    actor: req.user._id,
    action: 'PROJECT_UPDATED',
    entityType: 'Project',
    entityId: project._id,
    req,
  });

  return sendSuccess(res, 200, 'Project updated successfully', { project });
});

exports.updateProjectStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid project identifier.');
  }

  const project = await Project.findById(id);
  if (!project || project.status === 'REMOVED') {
    throw new ApiError(404, 'Project not found.');
  }

  if (!req.user._id.equals(project.owner) && req.user.role !== 'ADMIN') {
    throw new ApiError(403, 'Not authorized to change project status.');
  }

  project.status = status;
  await project.save();

  if (status === 'IN_PROGRESS') {
    await ProjectWorkspace.findOneAndUpdate(
      { project: project._id },
      { status: 'In Progress' }
    );
  } else if (status === 'COMPLETED') {
    await ProjectWorkspace.findOneAndUpdate(
      { project: project._id },
      { status: 'Completed', progressPercentage: 100 }
    );
  }

  return sendSuccess(res, 200, `Project status updated to ${status}`, { project });
});

exports.deleteProject = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid project identifier.');
  }

  const project = await Project.findById(id);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  if (!req.user._id.equals(project.owner) && req.user.role !== 'ADMIN') {
    throw new ApiError(403, 'Not authorized to delete this project.');
  }

  if (project.acceptedCount > 0 && req.user.role !== 'ADMIN') {
    project.status = 'CLOSED';
    project.visibility = 'HIDDEN';
    await project.save();
    return sendSuccess(
      res,
      200,
      'Project has accepted members so it was closed and hidden instead of permanently deleted.',
      { project }
    );
  }

  await Promise.all([
    Application.deleteMany({ project: project._id }),
    ProjectWorkspace.deleteOne({ project: project._id }),
    Project.deleteOne({ _id: project._id }),
  ]);

  await logActivity({
    actor: req.user._id,
    action: 'PROJECT_DELETED',
    entityType: 'Project',
    entityId: project._id,
    req,
  });

  return sendSuccess(res, 200, 'Project deleted successfully', {});
});

exports.uploadBanner = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid project identifier.');
  }
  if (!req.file) {
    throw new ApiError(400, 'Please select a banner image.');
  }

  const project = await Project.findById(id);
  if (!project || project.status === 'REMOVED') {
    throw new ApiError(404, 'Project not found.');
  }

  if (!req.user._id.equals(project.owner) && req.user.role !== 'ADMIN') {
    throw new ApiError(403, 'Not authorized to upload banner for this project.');
  }

  const uploaded = await persistUploadedFile(req.file, 'banners');
  project.banner = {
    url: uploaded.url,
    publicId: uploaded.publicId,
    storageType: uploaded.storageType,
  };
  await project.save();

  return sendSuccess(res, 200, 'Project banner uploaded successfully', {
    banner: project.banner,
  });
});

exports.toggleBookmark = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid project identifier.');
  }

  const project = await Project.findById(id);
  if (!project || project.status === 'REMOVED') {
    throw new ApiError(404, 'Project not found.');
  }

  const uid = req.user._id.toString();
  const alreadyBookmarked = project.bookmarks.some((b) => b.toString() === uid);

  if (alreadyBookmarked) {
    project.bookmarks = project.bookmarks.filter((b) => b.toString() !== uid);
  } else {
    project.bookmarks.push(req.user._id);
  }
  await project.save();

  return sendSuccess(
    res,
    200,
    alreadyBookmarked ? 'Removed from bookmarks' : 'Project bookmarked',
    {
      isBookmarked: !alreadyBookmarked,
      bookmarksCount: project.bookmarksCount,
    }
  );
});

exports.getMyProjects = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 20, 50);
  const { status } = req.query;

  const filter = {
    owner: req.user._id,
    status: { $ne: 'REMOVED' },
  };
  if (status) {
    filter.status = status;
  }

  const [projects, total] = await Promise.all([
    Project.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Project.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    'Your projects retrieved',
    { projects },
    buildPaginationMeta({ page, limit, total })
  );
});

exports.getBookmarkedProjects = asyncHandler(async (req, res) => {
  const projects = await Project.find({
    bookmarks: req.user._id,
    status: { $ne: 'REMOVED' },
  })
    .populate('owner', 'name role')
    .sort({ createdAt: -1 });

  const hydrated = await hydrateProjectOwners(projects);
  return sendSuccess(res, 200, 'Bookmarked projects retrieved', {
    projects: hydrated.map((p) => ({ ...p, isBookmarked: true })),
  });
});

exports.getRecommendedProjects = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({ user: req.user._id });
  const openProjects = await Project.find({
    visibility: 'PUBLIC',
    status: 'OPEN',
    owner: { $ne: req.user._id },
    availablePositions: { $gt: 0 },
    applicationDeadline: { $gte: new Date() },
  })
    .populate('owner', 'name role')
    .sort({ createdAt: -1 })
    .limit(40);

  const hydrated = await hydrateProjectOwners(openProjects);

  const skillMatched = hydrated
    .map((proj) => ({
      ...proj,
      recommendation: computeSkillMatch(profile, proj),
    }))
    .sort((a, b) => b.recommendation.matchingScore - a.recommendation.matchingScore)
    .slice(0, 8);

  const popular = [...hydrated]
    .sort((a, b) => (b.applicantsCount || 0) - (a.applicantsCount || 0))
    .slice(0, 4);

  const newest = hydrated.slice(0, 4);

  return sendSuccess(res, 200, 'Project recommendations retrieved', {
    recommended: skillMatched,
    popular,
    newest,
  });
});
