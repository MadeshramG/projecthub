const mongoose = require('mongoose');
const Application = require('../models/Application');
const Project = require('../models/Project');
const Team = require('../models/Team');
const StudentProfile = require('../models/StudentProfile');
const ProjectWorkspace = require('../models/ProjectWorkspace');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { runWithTransaction } = require('../utils/transactionHelper');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');

exports.createApplication = asyncHandler(async (req, res) => {
  const {
    projectId,
    applicationType,
    teamId,
    coverLetter,
    relevantSkills,
    githubProfile,
    portfolioUrl,
    screeningAnswers,
  } = req.body;

  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    throw new ApiError(400, 'Invalid project identifier.');
  }

  const project = await Project.findById(projectId);
  if (!project || project.status === 'REMOVED' || project.visibility === 'HIDDEN') {
    throw new ApiError(404, 'Project not found.');
  }

  if (project.owner.equals(req.user._id)) {
    throw new ApiError(400, 'You cannot apply to your own project.');
  }

  if (project.status !== 'OPEN') {
    throw new ApiError(400, `This project is not currently accepting applications (${project.status}).`);
  }

  if (new Date(project.applicationDeadline) < new Date()) {
    throw new ApiError(400, 'The application deadline for this project has passed.');
  }

  if (project.availablePositions <= 0) {
    throw new ApiError(400, 'No available positions remain for this project.');
  }

  if (project.participationType === 'Individual' && applicationType === 'TEAM') {
    throw new ApiError(400, 'This project only accepts individual applications.');
  }
  if (project.participationType === 'Team' && applicationType === 'INDIVIDUAL') {
    throw new ApiError(400, 'This project only accepts team applications.');
  }

  const existingActive = await Application.findOne({
    project: project._id,
    applicant: req.user._id,
    status: { $ne: 'WITHDRAWN' },
  });
  if (existingActive) {
    throw new ApiError(409, 'You have already applied to this project.');
  }

  let teamDoc = null;
  if (applicationType === 'TEAM') {
    if (!teamId || !mongoose.Types.ObjectId.isValid(teamId)) {
      throw new ApiError(400, 'A valid team must be selected for a team application.');
    }
    teamDoc = await Team.findById(teamId);
    if (!teamDoc) {
      throw new ApiError(404, 'Selected team not found.');
    }
    if (!teamDoc.leader.equals(req.user._id)) {
      throw new ApiError(403, 'Only the team leader can submit a team application.');
    }
    if (teamDoc.members.length > project.availablePositions) {
      throw new ApiError(
        400,
        `Team has ${teamDoc.members.length} members, exceeding available positions (${project.availablePositions}).`
      );
    }
    // Also ensure none of the team members already have an active accepted/pending application on this project
    const memberIds = teamDoc.members.map((m) => m.user);
    const conflict = await Application.findOne({
      project: project._id,
      applicant: { $in: memberIds },
      status: { $in: ['PENDING', 'UNDER_REVIEW', 'ACCEPTED'] },
    });
    if (conflict) {
      throw new ApiError(
        409,
        'One or more team members already have an active application for this project.'
      );
    }
  }

  const application = await Application.create({
    project: project._id,
    applicant: req.user._id,
    applicationType,
    team: teamDoc ? teamDoc._id : null,
    coverLetter,
    relevantSkills: relevantSkills || [],
    githubProfile: githubProfile || '',
    portfolioUrl: portfolioUrl || '',
    screeningAnswers: Array.isArray(screeningAnswers) ? screeningAnswers : [],
    status: 'PENDING',
  });

  await Project.findByIdAndUpdate(project._id, { $inc: { applicantsCount: 1 } });

  await createNotification({
    recipient: project.owner,
    sender: req.user._id,
    type: 'NEW_APPLICATION',
    title: 'New Project Application',
    message: `${req.user.name} applied ${applicationType === 'TEAM' ? 'with a team ' : ''}to "${project.title}".`,
    link: `/projects/${project._id}/applicants`,
    relatedEntity: { model: 'Application', id: application._id },
    sendTransactionalEmail: true,
  });

  await logActivity({
    actor: req.user._id,
    action: 'APPLICATION_SUBMITTED',
    entityType: 'Application',
    entityId: application._id,
    metadata: { projectId: project._id, applicationType },
    req,
  });

  return sendSuccess(res, 201, 'Application submitted successfully', { application });
});

exports.getMyApplications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 15, 50);
  const { status } = req.query;

  const filter = { applicant: req.user._id };
  if (status) filter.status = status;

  const [applications, total] = await Promise.all([
    Application.find(filter)
      .populate('project', 'title category projectType status applicationDeadline availablePositions banner owner ownerRole')
      .populate('team', 'name members')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Application.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    200,
    'Applications retrieved',
    { applications },
    buildPaginationMeta({ page, limit, total })
  );
});

exports.withdrawApplication = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid application identifier.');
  }

  const application = await Application.findById(id);
  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  if (!application.applicant.equals(req.user._id)) {
    throw new ApiError(403, 'You can only withdraw your own applications.');
  }

  if (!['PENDING', 'UNDER_REVIEW'].includes(application.status)) {
    throw new ApiError(
      400,
      `Cannot withdraw an application that is already ${application.status}.`
    );
  }

  application.status = 'WITHDRAWN';
  await application.save();

  await Project.findByIdAndUpdate(application.project, {
    $inc: { applicantsCount: -1 },
  });

  return sendSuccess(res, 200, 'Application withdrawn successfully', { application });
});

exports.getProjectApplications = asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    throw new ApiError(400, 'Invalid project identifier.');
  }

  const project = await Project.findById(projectId);
  if (!project || project.status === 'REMOVED') {
    throw new ApiError(404, 'Project not found.');
  }

  if (!project.owner.equals(req.user._id) && req.user.role !== 'ADMIN') {
    throw new ApiError(403, 'Only the project owner or an administrator can view applicants.');
  }

  const { status } = req.query;
  const filter = { project: project._id };
  if (status) filter.status = status;

  const applications = await Application.find(filter)
    .populate('applicant', 'name email role status')
    .populate({
      path: 'team',
      populate: { path: 'members.user', select: 'name email' },
    })
    .sort({ createdAt: -1 });

  const applicantIds = applications.map((a) => a.applicant?._id).filter(Boolean);
  const studentProfiles = await StudentProfile.find({ user: { $in: applicantIds } });
  const profileMap = new Map(studentProfiles.map((sp) => [sp.user.toString(), sp]));

  const enriched = applications.map((app) => ({
    ...app.toObject(),
    applicantProfile: profileMap.get(app.applicant?._id?.toString()) || null,
  }));

  return sendSuccess(res, 200, 'Project applications retrieved', {
    project,
    applications: enriched,
  });
});

exports.getOwnerApplications = asyncHandler(async (req, res) => {
  const ownedProjects = await Project.find({ owner: req.user._id }).select('_id title');
  const projectIds = ownedProjects.map((p) => p._id);

  const { status, projectId } = req.query;
  const filter = {
    project: projectId && mongoose.Types.ObjectId.isValid(projectId) ? projectId : { $in: projectIds },
    status: status || { $ne: 'WITHDRAWN' },
  };

  const applications = await Application.find(filter)
    .populate('project', 'title category status availablePositions requiredTeamSize')
    .populate('applicant', 'name email')
    .populate('team', 'name members')
    .sort({ createdAt: -1 });

  const applicantIds = applications.map((a) => a.applicant?._id).filter(Boolean);
  const profiles = await StudentProfile.find({ user: { $in: applicantIds } });
  const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));

  return sendSuccess(res, 200, 'Owner applications retrieved', {
    applications: applications.map((a) => ({
      ...a.toObject(),
      applicantProfile: profileMap.get(a.applicant?._id?.toString()) || null,
    })),
  });
});

exports.reviewApplication = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, selectionNotes } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid application identifier.');
  }

  const application = await Application.findById(id).populate('team');
  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  const project = await Project.findById(application.project);
  if (!project) {
    throw new ApiError(404, 'Associated project not found.');
  }

  if (!project.owner.equals(req.user._id) && req.user.role !== 'ADMIN') {
    throw new ApiError(403, 'Only the project owner or an administrator can review applications.');
  }

  if (application.status === 'WITHDRAWN') {
    throw new ApiError(400, 'This application was withdrawn by the student.');
  }
  if (application.status === 'ACCEPTED') {
    throw new ApiError(400, 'This application has already been accepted.');
  }

  let membersToEnroll = [{ user: application.applicant, role: 'Contributor' }];
  if (application.applicationType === 'TEAM' && application.team) {
    membersToEnroll = application.team.members.map((m) => ({
      user: m.user,
      role: m.role || 'Member',
    }));
  }

  if (status === 'ACCEPTED') {
    const seatsNeeded = membersToEnroll.length;
    if (project.availablePositions < seatsNeeded) {
      throw new ApiError(
        400,
        `Cannot accept: needs ${seatsNeeded} position(s), only ${project.availablePositions} available.`
      );
    }

    await runWithTransaction(async (session) => {
      const opts = session ? { session } : {};

      application.status = 'ACCEPTED';
      application.selectionNotes = selectionNotes || '';
      application.reviewedBy = req.user._id;
      application.reviewedAt = new Date();
      await application.save(opts);

      project.acceptedCount += seatsNeeded;
      project.availablePositions = Math.max(0, project.requiredTeamSize - project.acceptedCount);
      if (project.availablePositions === 0 && project.status === 'OPEN') {
        project.status = 'IN_PROGRESS';
      }
      await project.save(opts);

      let workspace = await ProjectWorkspace.findOne({ project: project._id }, null, opts);
      if (!workspace) {
        const [created] = await ProjectWorkspace.create(
          [
            {
              project: project._id,
              owner: project.owner,
              githubRepoUrl: project.githubRepoUrl || '',
              status: 'In Progress',
              members: [],
            },
          ],
          opts
        );
        workspace = created;
      }

      const existingIds = new Set(workspace.members.map((m) => m.user.toString()));
      for (const m of membersToEnroll) {
        if (!existingIds.has(m.user.toString())) {
          workspace.members.push({ user: m.user, role: m.role, addedAt: new Date() });
        }
      }
      if (workspace.status === 'Not Started') {
        workspace.status = 'In Progress';
      }
      await workspace.save(opts);
    });

    for (const m of membersToEnroll) {
      await createNotification({
        recipient: m.user,
        sender: req.user._id,
        type: 'APPLICATION_ACCEPTED',
        title: 'Application Accepted!',
        message: `Congratulations! You have been accepted into "${project.title}". Your project workspace is now active.`,
        link: `/workspace/${project._id}`,
        relatedEntity: { model: 'Project', id: project._id },
        sendTransactionalEmail: true,
      });
    }
  } else {
    application.status = status;
    application.selectionNotes = selectionNotes || '';
    application.reviewedBy = req.user._id;
    application.reviewedAt = new Date();
    await application.save();

    if (status === 'REJECTED') {
      await createNotification({
        recipient: application.applicant,
        sender: req.user._id,
        type: 'APPLICATION_REJECTED',
        title: 'Application Update',
        message: `Your application for "${project.title}" was not selected.${selectionNotes ? ` Note: ${selectionNotes}` : ''}`,
        link: '/student/applications',
        relatedEntity: { model: 'Application', id: application._id },
        sendTransactionalEmail: true,
      });
    }
  }

  await logActivity({
    actor: req.user._id,
    action: `APPLICATION_${status}`,
    entityType: 'Application',
    entityId: application._id,
    metadata: { projectId: project._id },
    req,
  });

  return sendSuccess(res, 200, `Application marked as ${status}`, { application, project });
});

exports.scheduleInterview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { scheduledAt, meetingUrl, notes } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid application identifier.');
  }

  const application = await Application.findById(id);
  if (!application) {
    throw new ApiError(404, 'Application not found.');
  }

  const project = await Project.findById(application.project);
  if (!project) {
    throw new ApiError(404, 'Associated project not found.');
  }

  if (!project.owner.equals(req.user._id) && req.user.role !== 'ADMIN') {
    throw new ApiError(403, 'Only the project owner or admin can schedule interviews.');
  }

  if (['REJECTED', 'WITHDRAWN'].includes(application.status)) {
    throw new ApiError(400, `Cannot schedule interview for a ${application.status} application.`);
  }

  application.interviewSchedule = {
    scheduledAt: new Date(scheduledAt),
    meetingUrl,
    notes: notes || '',
  };
  if (application.status === 'PENDING') {
    application.status = 'UNDER_REVIEW';
  }
  await application.save();

  await createNotification({
    recipient: application.applicant,
    sender: req.user._id,
    type: 'GENERAL',
    title: 'Interview / Kickoff Call Scheduled',
    message: `A meeting has been scheduled for "${project.title}" on ${new Date(
      scheduledAt
    ).toLocaleString()}.`,
    link: '/student/applications',
    relatedEntity: { model: 'Application', id: application._id },
  });

  return sendSuccess(res, 200, 'Interview scheduled successfully', { application });
});
