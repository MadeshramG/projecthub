/**
 * Optional manual demonstration seed script.
 * Run explicitly via: npm run seed:demo
 * Never executed automatically by the application server.
 */
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const {
  User,
  StudentProfile,
  OrganizationProfile,
  Project,
  Team,
  Application,
  ProjectWorkspace,
  Milestone,
  Task,
  Submission,
  Review,
  Notification,
} = require('../models');

const seedDemo = async () => {
  await connectDB();

  const existing = await User.findOne({ email: 'aarav.sharma@mit.edu' });
  if (existing) {
    console.log('[Seed Demo] Demo records already exist. Skipping duplicate creation.');
    await mongoose.disconnect();
    return;
  }

  const passwordHash = await User.hashPassword('DemoPass@2026');

  const [student1, student2, student3, org1, org2] = await User.create([
    {
      name: 'Aarav Sharma',
      email: 'aarav.sharma@mit.edu',
      passwordHash,
      role: 'STUDENT',
      isEmailVerified: true,
    },
    {
      name: 'Maya Patel',
      email: 'maya.patel@stanford.edu',
      passwordHash,
      role: 'STUDENT',
      isEmailVerified: true,
    },
    {
      name: 'Liam Chen',
      email: 'liam.chen@berkeley.edu',
      passwordHash,
      role: 'STUDENT',
      isEmailVerified: true,
    },
    {
      name: 'NovaTech Labs',
      email: 'projects@novatechlabs.io',
      passwordHash,
      role: 'ORGANIZATION',
      isEmailVerified: true,
    },
    {
      name: 'GreenPulse AI',
      email: 'talent@greenpulse.ai',
      passwordHash,
      role: 'ORGANIZATION',
      isEmailVerified: true,
    },
  ]);

  await StudentProfile.create([
    {
      user: student1._id,
      fullName: 'Aarav Sharma',
      collegeName: 'MIT Institute of Technology',
      department: 'Computer Science',
      academicYear: '3rd Year',
      bio: 'Full-stack MERN engineer passionate about developer tools and cloud-native web apps.',
      technicalSkills: ['React.js', 'Node.js', 'MongoDB', 'Express.js', 'REST APIs'],
      programmingLanguages: ['JavaScript', 'TypeScript', 'Python'],
      frameworks: ['React.js', 'Express.js', 'Tailwind CSS'],
      toolsAndTechnologies: ['Git', 'Docker', 'MongoDB Compass'],
      githubUrl: 'https://github.com/aaravsharma-dev',
      linkedinUrl: 'https://linkedin.com/in/aaravsharma',
      areasOfInterest: ['Web Development', 'Cloud Computing', 'Open Source Project'],
    },
    {
      user: student2._id,
      fullName: 'Maya Patel',
      collegeName: 'Stanford School of Engineering',
      department: 'Artificial Intelligence & Data Science',
      academicYear: '4th Year',
      bio: 'ML engineer & UI/UX designer building accessible AI interfaces and predictive analytics.',
      technicalSkills: ['Python', 'Machine Learning', 'TensorFlow', 'UI/UX Design', 'Figma'],
      programmingLanguages: ['Python', 'JavaScript'],
      frameworks: ['PyTorch', 'React.js', 'FastAPI'],
      toolsAndTechnologies: ['Figma', 'Jupyter', 'Git'],
      githubUrl: 'https://github.com/mayapatel-ai',
      areasOfInterest: ['Artificial Intelligence', 'Machine Learning', 'UI/UX Design'],
    },
    {
      user: student3._id,
      fullName: 'Liam Chen',
      collegeName: 'UC Berkeley',
      department: 'Electrical Engineering & CS',
      academicYear: '3rd Year',
      bio: 'Backend & security specialist focused on scalable microservices and database optimization.',
      technicalSkills: ['Node.js', 'MongoDB', 'Cybersecurity', 'PostgreSQL', 'Redis'],
      programmingLanguages: ['JavaScript', 'Go', 'Python'],
      frameworks: ['Express.js', 'Next.js'],
      toolsAndTechnologies: ['GitHub Actions', 'Linux', 'MongoDB Compass'],
      githubUrl: 'https://github.com/liamchen-sec',
      areasOfInterest: ['Cybersecurity', 'Cloud Computing', 'Software Development'],
    },
  ]);

  await OrganizationProfile.create([
    {
      user: org1._id,
      organizationName: 'NovaTech Labs',
      description: 'Product studio partnering with university developers to ship open-source and SaaS tools.',
      industry: 'Developer Tools & SaaS',
      organizationType: 'Software Company',
      website: 'https://novatechlabs.io',
      officialEmail: 'projects@novatechlabs.io',
      location: 'San Francisco, CA (Remote)',
      contactPerson: 'Elena Vance',
      contactNumber: '+1-415-555-0192',
      isVerified: true,
      verificationStatus: 'APPROVED',
      verifiedAt: new Date(),
    },
    {
      user: org2._id,
      organizationName: 'GreenPulse AI',
      description: 'Climate-tech startup leveraging ML and IoT telemetry for smart campus sustainability.',
      industry: 'Climate Technology & AI',
      organizationType: 'Startup',
      website: 'https://greenpulse.ai',
      officialEmail: 'talent@greenpulse.ai',
      location: 'Austin, TX',
      contactPerson: 'Marcus Reid',
      contactNumber: '+1-512-555-0148',
      isVerified: true,
      verificationStatus: 'APPROVED',
      verifiedAt: new Date(),
    },
  ]);

  const futureDate = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  const [proj1, proj2, proj3, proj4] = await Project.create([
    {
      owner: org1._id,
      ownerRole: 'ORGANIZATION',
      title: 'Real-Time API Telemetry & Performance Portal',
      description:
        'Design and build a developer-first telemetry dashboard that ingests API latency metrics, error rates, and endpoint health checks with interactive Recharts visualizations.',
      objectives: [
        'Build modular React dashboard with Tailwind CSS',
        'Implement Express REST ingestion & aggregation endpoints',
        'Store time-series telemetry logs in MongoDB with indexed queries',
      ],
      category: 'Web Development',
      projectType: 'Company Project',
      requiredSkills: ['React.js', 'Node.js', 'MongoDB', 'Tailwind CSS', 'Express.js'],
      experienceLevel: 'Intermediate',
      duration: '8 Weeks',
      applicationDeadline: futureDate(30),
      requiredTeamSize: 4,
      availablePositions: 4,
      participationType: 'Both',
      workMode: 'Remote',
      location: 'Remote',
      status: 'OPEN',
    },
    {
      owner: org2._id,
      ownerRole: 'ORGANIZATION',
      title: 'Smart Campus Energy Anomaly Detector',
      description:
        'Develop an ML pipeline and interactive web portal to detect anomalous power consumption across university buildings and recommend energy-saving schedules.',
      objectives: [
        'Train anomaly detection model on sensor time-series data',
        'Expose prediction endpoints via REST API',
        'Visualize daily energy savings in a clean dashboard',
      ],
      category: 'Machine Learning',
      projectType: 'Startup Project',
      requiredSkills: ['Python', 'Machine Learning', 'React.js', 'MongoDB'],
      experienceLevel: 'Intermediate',
      duration: '10 Weeks',
      applicationDeadline: futureDate(25),
      requiredTeamSize: 3,
      availablePositions: 3,
      participationType: 'Both',
      workMode: 'Hybrid',
      location: 'Austin, TX / Remote',
      status: 'OPEN',
    },
    {
      owner: student1._id,
      ownerRole: 'STUDENT',
      title: 'OpenSource Peer Code Review Assistant',
      description:
        'A collaborative platform where computer science students submit pull requests and receive structured architecture & security checklists from peer mentors.',
      objectives: [
        'Create repository review workflow with GitHub URLs',
        'Implement peer rubric scoring and feedback threads',
      ],
      category: 'Software Development',
      projectType: 'Student Idea',
      requiredSkills: ['React.js', 'Node.js', 'MongoDB', 'Git'],
      experienceLevel: 'Beginner',
      duration: '6 Weeks',
      applicationDeadline: futureDate(20),
      requiredTeamSize: 3,
      availablePositions: 3,
      participationType: 'Both',
      workMode: 'Remote',
      location: 'Remote',
      status: 'OPEN',
    },
    {
      owner: org1._id,
      ownerRole: 'ORGANIZATION',
      title: 'Zero-Trust Campus Authentication Microservice',
      description:
        'Completed collaboration building an RBAC and JWT session auditing gateway for student developer portals.',
      objectives: ['Implement JWT rotation and audit logging', 'Deliver security test suite'],
      category: 'Cybersecurity',
      projectType: 'Company Project',
      requiredSkills: ['Node.js', 'MongoDB', 'Cybersecurity', 'Express.js'],
      experienceLevel: 'Advanced',
      duration: '8 Weeks',
      applicationDeadline: futureDate(5),
      requiredTeamSize: 2,
      acceptedCount: 1,
      availablePositions: 1,
      participationType: 'Individual',
      workMode: 'Remote',
      location: 'Remote',
      status: 'COMPLETED',
      githubRepoUrl: 'https://github.com/novatechlabs/zero-trust-campus-auth',
    },
  ]);

  const ws1 = await ProjectWorkspace.create({
    project: proj1._id,
    owner: org1._id,
    status: 'Not Started',
  });
  await ProjectWorkspace.create({
    project: proj2._id,
    owner: org2._id,
    status: 'Not Started',
  });
  await ProjectWorkspace.create({
    project: proj3._id,
    owner: student1._id,
    status: 'Not Started',
  });
  const ws4 = await ProjectWorkspace.create({
    project: proj4._id,
    owner: org1._id,
    members: [{ user: student1._id, role: 'Backend Developer' }],
    status: 'Completed',
    progressPercentage: 100,
    githubRepoUrl: 'https://github.com/novatechlabs/zero-trust-campus-auth',
  });

  await Milestone.create({
    workspace: ws4._id,
    project: proj4._id,
    title: 'JWT Refresh Rotation & Audit Trail',
    description: 'Complete secure refresh token hashing and activity logs.',
    dueDate: new Date(),
    assignedMembers: [student1._id],
    status: 'APPROVED',
    submittedBy: student1._id,
    submittedAt: new Date(),
    reviewedBy: org1._id,
    reviewedAt: new Date(),
    createdBy: org1._id,
  });

  await Task.create({
    workspace: ws4._id,
    project: proj4._id,
    title: 'Write unit & integration tests for RBAC guards',
    assignedTo: student1._id,
    priority: 'High',
    status: 'Completed',
    createdBy: org1._id,
    completedAt: new Date(),
  });

  await Submission.create({
    project: proj4._id,
    workspace: ws4._id,
    submittedBy: student1._id,
    teamMembers: [student1._id],
    summary:
      'Delivered complete JWT rotation, HTTP-only cookie session handling, and MongoDB-backed audit logs with full endpoint coverage.',
    githubRepoUrl: 'https://github.com/novatechlabs/zero-trust-campus-auth',
    liveUrl: 'https://auth-gateway-demo.novatechlabs.io',
    status: 'APPROVED',
    ownerFeedback: 'Clean architecture and thorough security validation.',
    reviewedBy: org1._id,
    reviewedAt: new Date(),
  });

  await Review.create({
    reviewer: org1._id,
    reviewedUser: student1._id,
    project: proj4._id,
    rating: 5,
    feedback:
      'Aarav delivered production-ready authentication code ahead of schedule with excellent documentation.',
  });

  await StudentProfile.findOneAndUpdate(
    { user: student1._id },
    { averageRating: 5, totalReviews: 1 }
  );

  await Team.create({
    name: 'CloudBuilders Collective',
    description: 'Cross-university MERN + AI team ready for full-stack startup builds.',
    project: proj1._id,
    leader: student1._id,
    members: [
      { user: student1._id, role: 'Team Leader' },
      { user: student2._id, role: 'UI/UX Designer' },
    ],
    maxSize: 4,
    isOpenForRequests: true,
  });

  await Notification.create({
    recipient: student1._id,
    sender: org1._id,
    type: 'SUBMISSION_APPROVED',
    title: 'Welcome to ProjectHub!',
    message: 'Your completed Zero-Trust Campus Auth submission is approved and featured on your portfolio.',
    link: `/portfolio/${student1._id}`,
  });

  await Application.create({
    project: proj2._id,
    applicant: student2._id,
    applicationType: 'INDIVIDUAL',
    coverLetter:
      'I have built TensorFlow anomaly detectors for time-series sensor data and would love to lead the ML modeling.',
    relevantSkills: ['Python', 'Machine Learning', 'React.js'],
    githubProfile: 'https://github.com/mayapatel-ai',
    status: 'PENDING',
  });
  await Project.findByIdAndUpdate(proj2._id, { applicantsCount: 1 });

  console.log('[Seed Demo] Demo data seeded successfully into projecthub_db.');
  console.log('[Seed Demo] Sample Student: aarav.sharma@mit.edu / DemoPass@2026');
  console.log('[Seed Demo] Sample Organization: projects@novatechlabs.io / DemoPass@2026');
  await mongoose.disconnect();
};

seedDemo().catch((err) => {
  console.error('[Seed Demo Error]', err);
  process.exit(1);
});
