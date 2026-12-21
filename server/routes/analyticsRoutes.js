const express = require('express');
const analyticsController = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/admin', protect, authorize('ADMIN'), analyticsController.getAdminAnalytics);
router.get('/student', protect, authorize('STUDENT'), analyticsController.getStudentDashboard);
router.get(
  '/organization',
  protect,
  authorize('ORGANIZATION'),
  analyticsController.getOrganizationDashboard
);

module.exports = router;
