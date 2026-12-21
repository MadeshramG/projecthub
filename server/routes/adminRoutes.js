const express = require('express');
const adminController = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('ADMIN'));

router.get('/overview', adminController.getOverview);
router.get('/users', adminController.listUsers);
router.get('/users/:id', adminController.getUserDetail);
router.patch('/users/:id/suspend', adminController.suspendUser);
router.patch('/users/:id/reactivate', adminController.reactivateUser);

router.get('/organizations', adminController.listOrganizations);
router.get('/verifications', adminController.listVerificationRequests);
router.patch('/verifications/:id', adminController.reviewVerificationRequest);

router.get('/projects', adminController.listAllProjects);
router.patch('/projects/:id/moderation', adminController.updateProjectModeration);

router.get('/reports', adminController.listReports);
router.patch('/reports/:id', adminController.handleReport);

router.get('/logs', adminController.getActivityLogs);

module.exports = router;
