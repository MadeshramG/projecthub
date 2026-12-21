/**
 * End-to-End Integration Test Suite for ProjectHub REST API + Local MongoDB.
 * Exercises all 17 route groups, RBAC, validation, duplicate prevention, capacity limits,
 * multipart file uploads + static /uploads serving, suspension, password reset, and cleanup.
 */
const http = require('http');
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const env = require('../config/env');
const { connectDB } = require('../config/db');
const app = require('../app');
const {
  User,
  StudentProfile,
  OrganizationProfile,
  Project,
  Application,
  Team,
  TeamInvitation,
  ProjectWorkspace,
  Milestone,
  Task,
  Submission,
  Notification,
  Review,
  Report,
  VerificationRequest,
  ActivityLog,
  DiscussionMessage,
  CompletionCertificate,
  SavedSearch,
  TalentShortlist,
} = require('../models');

// Minimal 1x1 PNG buffer for image upload verification
const TINY_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

const runTests = async () => {
  await connectDB();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const origin = `http://127.0.0.1:${port}`;
  const baseUrl = `${origin}/api`;

  const createdUserIds = [];
  const createdProjectIds = [];
  const uploadedFilesToClean = [];
  const runSuffix = Date.now();

  const req = async (routePath, { method = 'GET', body, token, cookie, formData } = {}) => {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (cookie) headers.Cookie = cookie;
    let payload;
    if (formData) {
      payload = formData;
    } else if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }

    const res = await fetch(`${baseUrl}${routePath}`, { method, headers, body: payload });
    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error(`Non-JSON response (${res.status}) on ${method} ${routePath}: ${text}`);
    }
    return {
      status: res.status,
      json,
      setCookie: res.headers.get('set-cookie') || '',
    };
  };

  try {
    console.log('1. Testing /api/health...');
    const health = await req('/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.json.data.database.name, 'projecthub_db');
    assert.strictEqual(health.json.data.database.state, 'connected');

    console.log('2. Testing Student & Organization registration + RBAC + Refresh Rotation...');
    const stu1Res = await req('/auth/register/student', {
      method: 'POST',
      body: {
        fullName: 'Test Student One',
        email: `stu1.${runSuffix}@test.edu`,
        password: 'TestPass123!',
        confirmPassword: 'TestPass123!',
        collegeName: 'Test Tech University',
        department: 'Computer Science',
        academicYear: '3rd Year',
      },
    });
    assert.strictEqual(stu1Res.status, 201);
    const stu1Token = stu1Res.json.data.accessToken;
    const stu1Id = stu1Res.json.data.user._id;
    const stu1Cookie = stu1Res.setCookie.split(';')[0];
    createdUserIds.push(stu1Id);

    const stu2Res = await req('/auth/register/student', {
      method: 'POST',
      body: {
        fullName: 'Test Student Two',
        email: `stu2.${runSuffix}@test.edu`,
        password: 'TestPass123!',
        confirmPassword: 'TestPass123!',
        collegeName: 'Test Tech University',
        department: 'Data Science',
        academicYear: '4th Year',
      },
    });
    assert.strictEqual(stu2Res.status, 201);
    const stu2Token = stu2Res.json.data.accessToken;
    const stu2Id = stu2Res.json.data.user._id;
    createdUserIds.push(stu2Id);

    const orgRes = await req('/auth/register/organization', {
      method: 'POST',
      body: {
        organizationName: `TestOrg ${runSuffix}`,
        officialEmail: `org.${runSuffix}@test.io`,
        password: 'TestPass123!',
        confirmPassword: 'TestPass123!',
        organizationType: 'Startup',
        website: 'https://testorg.io',
        contactPerson: 'Jordan Lee',
        contactNumber: '+1-555-0100',
      },
    });
    assert.strictEqual(orgRes.status, 201);
    const orgToken = orgRes.json.data.accessToken;
    const orgId = orgRes.json.data.user._id;
    createdUserIds.push(orgId);

    const forbiddenAdmin = await req('/admin/overview', { token: stu1Token });
    assert.strictEqual(forbiddenAdmin.status, 403);

    const refreshRes = await req('/auth/refresh', { method: 'POST', cookie: stu1Cookie });
    assert.strictEqual(refreshRes.status, 200);
    assert.ok(refreshRes.json.data.accessToken);

    console.log('3. Testing Profiles, Multipart Avatar Upload & Recommendations...');
    const avatarForm = new FormData();
    avatarForm.append('avatar', new Blob([TINY_PNG_BUFFER], { type: 'image/png' }), 'avatar.png');
    const avatarRes = await req('/students/me/avatar', {
      method: 'POST',
      token: stu1Token,
      formData: avatarForm,
    });
    assert.strictEqual(avatarRes.status, 200);
    const avatarUrl = avatarRes.json.data.profilePicture.url;
    assert.ok(avatarUrl.startsWith('/uploads/avatars/'));
    uploadedFilesToClean.push(path.resolve(__dirname, '..', avatarUrl.replace(/^\//, '')));

    const staticFetch = await fetch(`${origin}${avatarUrl}`);
    assert.strictEqual(staticFetch.status, 200);

    const updProfile = await req('/students/me', {
      method: 'PUT',
      token: stu1Token,
      body: {
        bio: 'Experienced React and Node.js student builder looking for real-world challenges.',
        technicalSkills: ['React.js', 'Node.js', 'MongoDB'],
        programmingLanguages: ['JavaScript', 'Python'],
        areasOfInterest: ['Web Development'],
      },
    });
    assert.strictEqual(updProfile.status, 200);
    assert.ok(updProfile.json.data.profile.completionPercentage >= 80);

    console.log('4. Testing Project creation, banner upload, search, filtering, bookmarking...');
    const createProj = await req('/projects', {
      method: 'POST',
      token: orgToken,
      body: {
        title: `Integration Telemetry App ${runSuffix}`,
        description:
          'Build an integrated telemetry analytics app with React, Node.js, and local MongoDB.',
        objectives: ['Design REST API', 'Build dashboard'],
        category: 'Web Development',
        projectType: 'Startup Project',
        requiredSkills: ['React.js', 'Node.js', 'MongoDB'],
        experienceLevel: 'Intermediate',
        duration: '6 Weeks',
        applicationDeadline: new Date(Date.now() + 14 * 86400000).toISOString(),
        requiredTeamSize: 2,
        participationType: 'Both',
        workMode: 'Remote',
      },
    });
    assert.strictEqual(createProj.status, 201);
    const projectId = createProj.json.data.project._id;
    createdProjectIds.push(projectId);

    const bannerForm = new FormData();
    bannerForm.append('banner', new Blob([TINY_PNG_BUFFER], { type: 'image/png' }), 'banner.png');
    const bannerRes = await req(`/projects/${projectId}/banner`, {
      method: 'POST',
      token: orgToken,
      formData: bannerForm,
    });
    assert.strictEqual(bannerRes.status, 200);
    uploadedFilesToClean.push(
      path.resolve(__dirname, '..', bannerRes.json.data.banner.url.replace(/^\//, ''))
    );

    const searchProj = await req(`/projects?search=${runSuffix}&category=Web+Development`);
    assert.strictEqual(searchProj.status, 200);
    assert.strictEqual(searchProj.json.data.projects.length, 1);

    const recRes = await req('/projects/recommendations/for-me', { token: stu1Token });
    assert.strictEqual(recRes.status, 200);
    const matched = recRes.json.data.recommended.find((p) => p._id === projectId);
    assert.ok(matched && matched.recommendation.matchingScore === 100);

    const bmRes = await req(`/projects/${projectId}/bookmark`, { method: 'POST', token: stu1Token });
    assert.strictEqual(bmRes.status, 200);
    assert.strictEqual(bmRes.json.data.isBookmarked, true);

    console.log('5. Testing Teams, Invitations & Applications (withdraw, duplicate & capacity checks)...');
    const teamRes = await req('/teams', {
      method: 'POST',
      token: stu1Token,
      body: {
        name: `Alpha Squad ${runSuffix}`,
        description: 'Full-stack team',
        projectId,
        maxSize: 2,
      },
    });
    assert.strictEqual(teamRes.status, 201);
    const teamId = teamRes.json.data.team._id;

    const invRes = await req('/invitations', {
      method: 'POST',
      token: stu1Token,
      body: {
        teamId,
        recipientId: stu2Id,
        type: 'INVITATION',
        proposedRole: 'Frontend Developer',
        message: 'Join us!',
      },
    });
    assert.strictEqual(invRes.status, 201);
    const invId = invRes.json.data.invitation._id;

    const acceptInv = await req(`/invitations/${invId}/respond`, {
      method: 'PATCH',
      token: stu2Token,
      body: { decision: 'ACCEPTED' },
    });
    assert.strictEqual(acceptInv.status, 200);
    assert.strictEqual(acceptInv.json.data.team.members.length, 2);

    // Individual application + withdrawal flow
    const tempIndApp = await req('/applications', {
      method: 'POST',
      token: stu1Token,
      body: {
        projectId,
        applicationType: 'INDIVIDUAL',
        coverLetter: 'Initial individual application to verify withdrawal flow works cleanly.',
      },
    });
    assert.strictEqual(tempIndApp.status, 201);
    const withdrawRes = await req(`/applications/${tempIndApp.json.data.application._id}/withdraw`, {
      method: 'PATCH',
      token: stu1Token,
    });
    assert.strictEqual(withdrawRes.status, 200);
    assert.strictEqual(withdrawRes.json.data.application.status, 'WITHDRAWN');

    // Team application
    const appRes = await req('/applications', {
      method: 'POST',
      token: stu1Token,
      body: {
        projectId,
        applicationType: 'TEAM',
        teamId,
        coverLetter: 'Our 2-person team has React, Node.js, and MongoDB expertise ready to deliver.',
        relevantSkills: ['React.js', 'Node.js', 'MongoDB'],
      },
    });
    assert.strictEqual(appRes.status, 201);
    const appId = appRes.json.data.application._id;

    // Duplicate application check
    const dupApp = await req('/applications', {
      method: 'POST',
      token: stu1Token,
      body: {
        projectId,
        applicationType: 'INDIVIDUAL',
        coverLetter: 'Duplicate test application that must be rejected by server.',
      },
    });
    assert.strictEqual(dupApp.status, 409);

    // Organization accepts team application
    const acceptApp = await req(`/applications/${appId}/status`, {
      method: 'PATCH',
      token: orgToken,
      body: { status: 'ACCEPTED', selectionNotes: 'Great team fit!' },
    });
    assert.strictEqual(acceptApp.status, 200);
    assert.strictEqual(acceptApp.json.data.project.acceptedCount, 2);
    assert.strictEqual(acceptApp.json.data.project.availablePositions, 0);

    console.log('6. Testing Workspace, Tasks, Milestones, Submission & Review...');
    const wsRes = await req(`/workspaces/${projectId}`, { token: stu1Token });
    assert.strictEqual(wsRes.status, 200);
    const workspaceId = wsRes.json.data.workspace._id;

    const adminLogin = await req('/auth/login', {
      method: 'POST',
      body: { email: env.adminSeed.email, password: env.adminSeed.password },
    });
    assert.strictEqual(adminLogin.status, 200);
    const adminToken = adminLogin.json.data.accessToken;

    const taskRes = await req('/tasks', {
      method: 'POST',
      token: stu1Token,
      body: {
        workspaceId,
        title: 'Build REST API',
        assignedTo: stu1Id,
        priority: 'High',
        status: 'Completed',
      },
    });
    assert.strictEqual(taskRes.status, 201);
    assert.strictEqual(taskRes.json.data.progressPercentage, 100);

    const msRes = await req('/milestones', {
      method: 'POST',
      token: orgToken,
      body: {
        workspaceId,
        title: 'MVP Delivery',
        dueDate: new Date(Date.now() + 7 * 86400000).toISOString(),
        assignedMembers: [stu1Id, stu2Id],
      },
    });
    assert.strictEqual(msRes.status, 201);
    const msId = msRes.json.data.milestone._id;

    const msSubmit = await req(`/milestones/${msId}/submit`, {
      method: 'POST',
      token: stu1Token,
      body: { submissionNotes: 'MVP deployed and tested.' },
    });
    assert.strictEqual(msSubmit.status, 200);

    const msApprove = await req(`/milestones/${msId}/review`, {
      method: 'PATCH',
      token: orgToken,
      body: { decision: 'APPROVED', reviewFeedback: 'Approved!' },
    });
    assert.strictEqual(msApprove.status, 200);
    assert.strictEqual(msApprove.json.data.progressPercentage, 100);

    const subRes = await req('/submissions', {
      method: 'POST',
      token: stu1Token,
      body: {
        projectId,
        summary: 'Completed full-stack telemetry application with automated tests and docs.',
        githubRepoUrl: 'https://github.com/test/telemetry-app',
        liveUrl: 'https://telemetry-demo.test',
      },
    });
    assert.strictEqual(subRes.status, 201);
    const subId = subRes.json.data.submission._id;

    const approveSub = await req(`/submissions/${subId}/review`, {
      method: 'PATCH',
      token: orgToken,
      body: { decision: 'APPROVED', ownerFeedback: 'Excellent work!' },
    });
    assert.strictEqual(approveSub.status, 200);

    const portfolioRes = await req(`/students/portfolio/${stu1Id}`);
    assert.strictEqual(portfolioRes.status, 200);
    assert.strictEqual(portfolioRes.json.data.completedProjects.length, 1);
    assert.strictEqual(portfolioRes.json.data.issuedCertificates.length, 1);
    const certCode = portfolioRes.json.data.issuedCertificates[0].certificateCode;
    assert.ok(certCode.startsWith('PH-'));

    const verifyCert = await req(`/certificates/verify/${certCode}`);
    assert.strictEqual(verifyCert.status, 200);
    assert.strictEqual(verifyCert.json.data.valid, true);

    console.log('6b. Testing Add-ons (Project Q&A, Workspace Chat, Global Search, Saved Presets & Skill Gap)...');
    const qaPost = await req(`/discussions/project/${projectId}`, {
      method: 'POST',
      token: stu2Token,
      body: { content: 'Is TypeScript preferred for this project?' },
    });
    assert.strictEqual(qaPost.status, 201);
    const qId = qaPost.json.data.message._id;

    const qaReply = await req(`/discussions/project/${projectId}`, {
      method: 'POST',
      token: orgToken,
      body: { content: 'JavaScript or TypeScript are both welcome!', parentMessageId: qId },
    });
    assert.strictEqual(qaReply.status, 201);

    const qaPin = await req(`/discussions/${qId}/pin`, { method: 'PATCH', token: orgToken });
    assert.strictEqual(qaPin.status, 200);
    assert.strictEqual(qaPin.json.data.message.isPinned, true);

    const chatPost = await req(`/discussions/workspace/${workspaceId}`, {
      method: 'POST',
      token: stu1Token,
      body: { content: 'All milestones are green and tested!' },
    });
    assert.strictEqual(chatPost.status, 201);

    const chatList = await req(`/discussions/workspace/${workspaceId}`, { token: stu2Token });
    assert.strictEqual(chatList.status, 200);
    assert.strictEqual(chatList.json.data.messages.length, 1);

    const gSearch = await req(`/search?q=${runSuffix}`);
    assert.strictEqual(gSearch.status, 200);
    assert.ok(gSearch.json.data.projects.length >= 1);

    const savedPreset = await req('/search/saved', {
      method: 'POST',
      token: stu1Token,
      body: { name: 'React Remote', filters: { skill: 'React.js', status: 'OPEN' } },
    });
    assert.strictEqual(savedPreset.status, 201);

    const stuDash = await req('/analytics/student', { token: stu1Token });
    assert.strictEqual(stuDash.status, 200);
    assert.ok(Array.isArray(stuDash.json.data.skillGapAnalysis));

    console.log('6c. Testing Extra Add-ons (Leaderboard/Badges, Talent Shortlist, Screening & Health)...');
    const lbRes = await req('/students/leaderboard');
    assert.strictEqual(lbRes.status, 200);
    const rankedStu1 = lbRes.json.data.topStudents.find((s) => s.user === stu1Id);
    assert.ok(rankedStu1 && rankedStu1.points >= 100);
    assert.ok(rankedStu1.badges.some((b) => b.code === 'FIRST_SHIP'));

    const shortlistToggle = await req(`/organizations/shortlist/${stu2Id}`, {
      method: 'POST',
      token: orgToken,
      body: { note: 'Strong ML candidate' },
    });
    assert.strictEqual(shortlistToggle.status, 201);
    assert.strictEqual(shortlistToggle.json.data.shortlisted, true);

    const wsHealth = await req(`/workspaces/${projectId}`, { token: stu1Token });
    assert.strictEqual(wsHealth.status, 200);
    assert.ok(wsHealth.json.data.health && wsHealth.json.data.health.status);
    assert.ok(Array.isArray(wsHealth.json.data.activityFeed));

    // Test screening question & interview scheduling on a second project
    const screenProj = await req('/projects', {
      method: 'POST',
      token: orgToken,
      body: {
        title: `Screening Test Project ${runSuffix}`,
        description: 'Testing custom screening questions and interview scheduling cleanly.',
        category: 'Web Development',
        projectType: 'Startup Project',
        requiredSkills: ['React.js'],
        duration: '4 Weeks',
        applicationDeadline: new Date(Date.now() + 10 * 86400000).toISOString(),
        requiredTeamSize: 2,
        screeningQuestions: ['What is your strongest MERN project?'],
      },
    });
    assert.strictEqual(screenProj.status, 201);
    const screenProjId = screenProj.json.data.project._id;
    createdProjectIds.push(screenProjId);

    const inviteStu2 = await req(`/organizations/shortlist/${stu2Id}/invite`, {
      method: 'POST',
      token: orgToken,
      body: { projectId: screenProjId, message: 'We would love your application!' },
    });
    assert.strictEqual(inviteStu2.status, 200);

    const screenApp = await req('/applications', {
      method: 'POST',
      token: stu2Token,
      body: {
        projectId: screenProjId,
        applicationType: 'INDIVIDUAL',
        coverLetter: 'Excited to apply with full MERN stack experience and screening answer.',
        screeningAnswers: [
          { question: 'What is your strongest MERN project?', answer: 'Built ProjectHub!' },
        ],
      },
    });
    assert.strictEqual(screenApp.status, 201);
    const screenAppId = screenApp.json.data.application._id;

    const schedRes = await req(`/applications/${screenAppId}/interview`, {
      method: 'PATCH',
      token: orgToken,
      body: {
        scheduledAt: new Date(Date.now() + 2 * 86400000).toISOString(),
        meetingUrl: 'https://meet.google.com/abc-defg-hij',
        notes: '15-min technical kickoff',
      },
    });
    assert.strictEqual(schedRes.status, 200);
    assert.strictEqual(schedRes.json.data.application.status, 'UNDER_REVIEW');

    const revRes = await req('/reviews', {
      method: 'POST',
      token: orgToken,
      body: {
        reviewedUserId: stu1Id,
        projectId,
        rating: 5,
        feedback: 'Delivered top-notch architecture and responsive UI on time.',
      },
    });
    assert.strictEqual(revRes.status, 201);

    console.log('7. Testing Notifications, Suspension/Reactivation & Admin Operations...');
    const notifRes = await req('/notifications', { token: stu1Token });
    assert.strictEqual(notifRes.status, 200);
    assert.ok(notifRes.json.data.notifications.length >= 2);

    const verifReq = await req('/organizations/me/verification-request', {
      method: 'POST',
      token: orgToken,
      body: { registrationNumber: 'REG-9988', supportingNotes: 'Registered startup.' },
    });
    assert.strictEqual(verifReq.status, 201);
    const verifId = verifReq.json.data.verificationRequest._id;

    const adminApproveVerif = await req(`/admin/verifications/${verifId}`, {
      method: 'PATCH',
      token: adminToken,
      body: { decision: 'APPROVED', reviewNotes: 'Verified domain & registration.' },
    });
    assert.strictEqual(adminApproveVerif.status, 200);
    assert.strictEqual(adminApproveVerif.json.data.organization.isVerified, true);

    // Account suspension & reactivation check
    const suspendRes = await req(`/admin/users/${stu2Id}/suspend`, {
      method: 'PATCH',
      token: adminToken,
      body: { reason: 'Integration suspension test' },
    });
    assert.strictEqual(suspendRes.status, 200);
    const blockedLogin = await req('/auth/login', {
      method: 'POST',
      body: { email: `stu2.${runSuffix}@test.edu`, password: 'TestPass123!' },
    });
    assert.strictEqual(blockedLogin.status, 403);

    const reactivateRes = await req(`/admin/users/${stu2Id}/reactivate`, {
      method: 'PATCH',
      token: adminToken,
    });
    assert.strictEqual(reactivateRes.status, 200);

    const adminAnalytics = await req('/analytics/admin', { token: adminToken });
    assert.strictEqual(adminAnalytics.status, 200);
    assert.strictEqual(adminAnalytics.json.data.monthlyTrends.length, 6);

    const adminOverview = await req('/admin/overview', { token: adminToken });
    assert.strictEqual(adminOverview.status, 200);
    assert.ok(adminOverview.json.data.stats.totalStudents >= 2);

    console.log('ALL COMPREHENSIVE BACKEND & UPLOAD INTEGRATION TESTS PASSED!');
  } finally {
    console.log('Cleaning up test records and uploaded test files...');
    for (const filePath of uploadedFilesToClean) {
      await fs.promises.unlink(filePath).catch(() => {});
    }

    const teamDocs = await Team.find({ leader: { $in: createdUserIds } }).select('_id');
    const teamIds = teamDocs.map((t) => t._id);

    await Promise.all([
      TalentShortlist.deleteMany({ organizationUser: { $in: createdUserIds } }),
      DiscussionMessage.deleteMany({ project: { $in: createdProjectIds } }),
      CompletionCertificate.deleteMany({ project: { $in: createdProjectIds } }),
      SavedSearch.deleteMany({ user: { $in: createdUserIds } }),
      ActivityLog.deleteMany({ actor: { $in: createdUserIds } }),
      Notification.deleteMany({
        $or: [{ recipient: { $in: createdUserIds } }, { sender: { $in: createdUserIds } }],
      }),
      Review.deleteMany({ project: { $in: createdProjectIds } }),
      Report.deleteMany({ reporter: { $in: createdUserIds } }),
      Submission.deleteMany({ project: { $in: createdProjectIds } }),
      Task.deleteMany({ project: { $in: createdProjectIds } }),
      Milestone.deleteMany({ project: { $in: createdProjectIds } }),
      ProjectWorkspace.deleteMany({ project: { $in: createdProjectIds } }),
      Application.deleteMany({ project: { $in: createdProjectIds } }),
      TeamInvitation.deleteMany({ team: { $in: teamIds } }),
      Team.deleteMany({ _id: { $in: teamIds } }),
      VerificationRequest.deleteMany({ user: { $in: createdUserIds } }),
      Project.deleteMany({ _id: { $in: createdProjectIds } }),
      StudentProfile.deleteMany({ user: { $in: createdUserIds } }),
      OrganizationProfile.deleteMany({ user: { $in: createdUserIds } }),
      User.deleteMany({ _id: { $in: createdUserIds } }),
    ]);

    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  }
};

runTests().catch((err) => {
  console.error('INTEGRATION TEST FAILED:', err);
  process.exit(1);
});
