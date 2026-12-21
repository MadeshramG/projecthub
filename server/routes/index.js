const express = require('express');
const mongoose = require('mongoose');
const { sendSuccess } = require('../utils/ApiResponse');

const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const studentRoutes = require('./studentRoutes');
const organizationRoutes = require('./organizationRoutes');
const projectRoutes = require('./projectRoutes');
const applicationRoutes = require('./applicationRoutes');
const teamRoutes = require('./teamRoutes');
const invitationRoutes = require('./invitationRoutes');
const workspaceRoutes = require('./workspaceRoutes');
const milestoneRoutes = require('./milestoneRoutes');
const taskRoutes = require('./taskRoutes');
const submissionRoutes = require('./submissionRoutes');
const notificationRoutes = require('./notificationRoutes');
const reviewRoutes = require('./reviewRoutes');
const reportRoutes = require('./reportRoutes');
const adminRoutes = require('./adminRoutes');
const analyticsRoutes = require('./analyticsRoutes');
const discussionRoutes = require('./discussionRoutes');
const certificateRoutes = require('./certificateRoutes');
const searchRoutes = require('./searchRoutes');

const router = express.Router();

router.get('/health', (_req, res) => {
  const readyState = mongoose.connection.readyState;
  const states = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };

  return sendSuccess(res, readyState === 1 ? 200 : 503, 'ProjectHub API health check', {
    status: readyState === 1 ? 'healthy' : 'degraded',
    database: {
      name: mongoose.connection.name || 'projecthub_db',
      host: mongoose.connection.host || '127.0.0.1',
      state: states[readyState] || 'unknown',
    },
    uptimeSeconds: Math.round(process.uptime()),
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/students', studentRoutes);
router.use('/organizations', organizationRoutes);
router.use('/projects', projectRoutes);
router.use('/applications', applicationRoutes);
router.use('/teams', teamRoutes);
router.use('/invitations', invitationRoutes);
router.use('/workspaces', workspaceRoutes);
router.use('/milestones', milestoneRoutes);
router.use('/tasks', taskRoutes);
router.use('/submissions', submissionRoutes);
router.use('/notifications', notificationRoutes);
router.use('/reviews', reviewRoutes);
router.use('/reports', reportRoutes);
router.use('/admin', adminRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/discussions', discussionRoutes);
router.use('/certificates', certificateRoutes);
router.use('/search', searchRoutes);

module.exports = router;
