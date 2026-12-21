const mongoose = require('mongoose');
const { z } = require('zod');
const Project = require('../models/Project');
const StudentProfile = require('../models/StudentProfile');
const OrganizationProfile = require('../models/OrganizationProfile');
const User = require('../models/User');
const SavedSearch = require('../models/SavedSearch');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const savedSearchSchema = z.object({
  name: z.string().trim().min(2, 'Preset name must be at least 2 characters').max(80),
  filters: z
    .object({
      search: z.string().optional().default(''),
      category: z.string().optional().default(''),
      projectType: z.string().optional().default(''),
      skill: z.string().optional().default(''),
      duration: z.string().optional().default(''),
      participationType: z.string().optional().default(''),
      status: z.string().optional().default('ALL'),
      sort: z.string().optional().default('newest'),
    })
    .default({}),
});

exports.globalSearch = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) {
    return sendSuccess(res, 200, 'Empty search query', {
      projects: [],
      students: [],
      organizations: [],
    });
  }

  const regex = new RegExp(escapeRegex(q), 'i');

  const [activeStudentIds, activeOrgIds] = await Promise.all([
    User.find({ role: 'STUDENT', status: 'ACTIVE' }).distinct('_id'),
    User.find({ role: 'ORGANIZATION', status: 'ACTIVE' }).distinct('_id'),
  ]);

  const [projects, students, organizations] = await Promise.all([
    Project.find({
      visibility: 'PUBLIC',
      status: { $in: ['OPEN', 'IN_PROGRESS', 'COMPLETED'] },
      $or: [{ title: regex }, { category: regex }, { requiredSkills: regex }],
    })
      .select('title category projectType status availablePositions requiredTeamSize')
      .sort({ createdAt: -1 })
      .limit(5),
    StudentProfile.find({
      user: { $in: activeStudentIds },
      profileVisibility: 'PUBLIC',
      $or: [{ fullName: regex }, { collegeName: regex }, { technicalSkills: regex }],
    })
      .select('user fullName collegeName department portfolioSlug technicalSkills')
      .limit(5),
    OrganizationProfile.find({
      user: { $in: activeOrgIds },
      $or: [{ organizationName: regex }, { industry: regex }, { organizationType: regex }],
    })
      .select('user organizationName organizationType industry isVerified')
      .limit(5),
  ]);

  return sendSuccess(res, 200, 'Global search results', {
    projects,
    students,
    organizations,
  });
});

exports.listSavedSearches = asyncHandler(async (req, res) => {
  const presets = await SavedSearch.find({ user: req.user._id }).sort({ createdAt: -1 });
  return sendSuccess(res, 200, 'Saved searches retrieved', { presets });
});

exports.createSavedSearch = asyncHandler(async (req, res) => {
  const { name, filters } = savedSearchSchema.parse(req.body);
  const existingCount = await SavedSearch.countDocuments({ user: req.user._id });
  if (existingCount >= 12) {
    throw new ApiError(400, 'Maximum of 12 saved search presets reached.');
  }

  const preset = await SavedSearch.create({
    user: req.user._id,
    name,
    filters,
  });

  return sendSuccess(res, 201, 'Search preset saved', { preset });
});

exports.deleteSavedSearch = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid preset identifier.');
  }
  await SavedSearch.deleteOne({ _id: id, user: req.user._id });
  return sendSuccess(res, 200, 'Saved preset deleted', {});
});
