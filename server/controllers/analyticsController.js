const User = require('../models/User');
const Project = require('../models/Project');
const Application = require('../models/Application');
const Submission = require('../models/Submission');
const StudentProfile = require('../models/StudentProfile');
const ProjectWorkspace = require('../models/ProjectWorkspace');
const Milestone = require('../models/Milestone');
const Task = require('../models/Task');
const Notification = require('../models/Notification');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { computeSkillMatch } = require('../services/recommendationService');
const { createNotification } = require('../services/notificationService');

exports.getAdminAnalytics = asyncHandler(async (_req, res) => {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [
    userTrends,
    projectTrends,
    applicationStats,
    categoryStats,
    projectStatusStats,
  ] = await Promise.all([
    User.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo }, role: { $in: ['STUDENT', 'ORGANIZATION'] } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            role: '$role',
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Project.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo }, status: { $ne: 'REMOVED' } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          published: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Application.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Project.aggregate([
      { $match: { status: { $ne: 'REMOVED' } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
    Project.aggregate([
      { $match: { status: { $ne: 'REMOVED' } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const trendMap = new Map();
  for (let i = 0; i < 6; i++) {
    const d = new Date(sixMonthsAgo);
    d.setMonth(sixMonthsAgo.getMonth() + i);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    trendMap.set(key, {
      label: `${monthNames[d.getMonth()]} ${d.getFullYear()}`,
      students: 0,
      organizations: 0,
      projects: 0,
      completedProjects: 0,
    });
  }

  for (const row of userTrends) {
    const key = `${row._id.year}-${row._id.month}`;
    const entry = trendMap.get(key);
    if (entry) {
      if (row._id.role === 'STUDENT') entry.students = row.count;
      if (row._id.role === 'ORGANIZATION') entry.organizations = row.count;
    }
  }

  for (const row of projectTrends) {
    const key = `${row._id.year}-${row._id.month}`;
    const entry = trendMap.get(key);
    if (entry) {
      entry.projects = row.published;
      entry.completedProjects = row.completed;
    }
  }

  return sendSuccess(res, 200, 'Admin analytics retrieved', {
    monthlyTrends: Array.from(trendMap.values()),
    applicationBreakdown: applicationStats.map((a) => ({ status: a._id, count: a.count })),
    categoryDistribution: categoryStats.map((c) => ({ category: c._id, count: c.count })),
    projectStatusBreakdown: projectStatusStats.map((p) => ({ status: p._id, count: p.count })),
  });
});

exports.getStudentDashboard = asyncHandler(async (req, res) => {
  const [
    profile,
    recentApplications,
    activeWorkspaces,
    completedSubmissionsCount,
    recentNotifications,
    openProjects,
    upcomingTasks,
    upcomingMilestones,
  ] = await Promise.all([
    StudentProfile.findOne({ user: req.user._id }),
    Application.find({ applicant: req.user._id })
      .populate('project', 'title category status applicationDeadline')
      .sort({ createdAt: -1 })
      .limit(5),
    ProjectWorkspace.find({
      $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
      status: { $in: ['Not Started', 'In Progress', 'Under Review'] },
    })
      .populate('project', 'title category status applicationDeadline banner')
      .sort({ updatedAt: -1 })
      .limit(5),
    Submission.countDocuments({
      $or: [{ submittedBy: req.user._id }, { teamMembers: req.user._id }],
      status: 'APPROVED',
    }),
    Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(5),
    Project.find({
      visibility: 'PUBLIC',
      status: 'OPEN',
      owner: { $ne: req.user._id },
      applicationDeadline: { $gte: new Date() },
    })
      .populate('owner', 'name role')
      .sort({ createdAt: -1 })
      .limit(30),
    Task.find({
      assignedTo: req.user._id,
      status: { $ne: 'Completed' },
      deadline: { $gte: new Date() },
    })
      .populate('project', 'title')
      .sort({ deadline: 1 })
      .limit(5),
    Milestone.find({
      assignedMembers: req.user._id,
      status: { $in: ['PENDING', 'IN_PROGRESS', 'REVISION_REQUESTED'] },
      dueDate: { $gte: new Date() },
    })
      .populate('project', 'title')
      .sort({ dueDate: 1 })
      .limit(5),
  ]);

  const recommended = openProjects
    .map((proj) => {
      const match = computeSkillMatch(profile, proj);
      return {
        ...proj.toObject(),
        recommendation: match,
      };
    })
    .sort((a, b) => b.recommendation.matchingScore - a.recommendation.matchingScore)
    .slice(0, 6);

  // Skill Gap Analyzer across open projects
  const missingFreq = new Map();
  for (const proj of openProjects) {
    const match = computeSkillMatch(profile, proj);
    for (const ms of match.missingSkills) {
      const key = ms.trim();
      if (!key) continue;
      const entry = missingFreq.get(key) || { skill: key, demandCount: 0 };
      entry.demandCount += 1;
      missingFreq.set(key, entry);
    }
  }
  const skillGapAnalysis = Array.from(missingFreq.values())
    .sort((a, b) => b.demandCount - a.demandCount)
    .slice(0, 6);

  // Automated 48-hour deadline reminders (idempotent per task/milestone)
  const in48Hours = new Date(Date.now() + 48 * 60 * 60 * 1000);
  const dueSoonItems = [
    ...upcomingTasks
      .filter((t) => new Date(t.deadline) <= in48Hours)
      .map((t) => ({
        model: 'Task',
        id: t._id,
        title: `Task Due Soon: ${t.title}`,
        message: `Task "${t.title}" in "${t.project?.title || 'Project'}" is due within 48 hours.`,
        link: `/workspace/${t.project?._id || ''}`,
      })),
    ...upcomingMilestones
      .filter((m) => new Date(m.dueDate) <= in48Hours)
      .map((m) => ({
        model: 'Milestone',
        id: m._id,
        title: `Milestone Due Soon: ${m.title}`,
        message: `Milestone "${m.title}" in "${m.project?.title || 'Project'}" is due within 48 hours.`,
        link: `/workspace/${m.project?._id || ''}`,
      })),
  ];

  for (const item of dueSoonItems) {
    const alreadyNotified = await Notification.exists({
      recipient: req.user._id,
      type: 'UPCOMING_DEADLINE',
      'relatedEntity.id': item.id,
    });
    if (!alreadyNotified) {
      await createNotification({
        recipient: req.user._id,
        type: 'UPCOMING_DEADLINE',
        title: item.title,
        message: item.message,
        link: item.link,
        relatedEntity: { model: item.model, id: item.id },
      });
    }
  }

  return sendSuccess(res, 200, 'Student dashboard retrieved', {
    profile,
    stats: {
      profileCompletion: profile?.completionPercentage || 0,
      applicationsCount: await Application.countDocuments({ applicant: req.user._id }),
      activeProjectsCount: activeWorkspaces.length,
      completedProjectsCount: completedSubmissionsCount,
      unreadNotificationsCount: await Notification.countDocuments({
        recipient: req.user._id,
        isRead: false,
      }),
    },
    recommendedProjects: recommended,
    skillGapAnalysis,
    recentApplications,
    activeProjects: activeWorkspaces,
    upcomingDeadlines: {
      tasks: upcomingTasks,
      milestones: upcomingMilestones,
    },
    recentNotifications,
  });
});

exports.getOrganizationDashboard = asyncHandler(async (req, res) => {
  const myProjects = await Project.find({
    owner: req.user._id,
    status: { $ne: 'REMOVED' },
  }).sort({ createdAt: -1 });

  const projectIds = myProjects.map((p) => p._id);

  const [totalApplications, pendingApplications, recentApplicants, unreadNotifications] =
    await Promise.all([
      Application.countDocuments({ project: { $in: projectIds }, status: { $ne: 'WITHDRAWN' } }),
      Application.countDocuments({
        project: { $in: projectIds },
        status: { $in: ['PENDING', 'UNDER_REVIEW'] },
      }),
      Application.find({ project: { $in: projectIds }, status: { $ne: 'WITHDRAWN' } })
        .populate('project', 'title')
        .populate('applicant', 'name email')
        .sort({ createdAt: -1 })
        .limit(8),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ]);

  const activeProjects = myProjects.filter((p) => ['OPEN', 'IN_PROGRESS'].includes(p.status));
  const completedProjects = myProjects.filter((p) => p.status === 'COMPLETED');

  const projectPerformance = myProjects.slice(0, 6).map((p) => ({
    title: p.title.length > 22 ? `${p.title.slice(0, 22)}...` : p.title,
    applicants: p.applicantsCount || 0,
    views: p.viewsCount || 0,
    bookmarks: p.bookmarksCount || 0,
    accepted: p.acceptedCount || 0,
  }));

  return sendSuccess(res, 200, 'Organization dashboard retrieved', {
    stats: {
      publishedProjects: myProjects.length,
      activeProjects: activeProjects.length,
      completedProjects: completedProjects.length,
      totalApplications,
      pendingApplications,
      unreadNotifications,
    },
    recentApplicants,
    projectPerformance,
    projects: myProjects.slice(0, 6),
  });
});
