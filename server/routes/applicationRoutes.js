const express = require('express');
const applicationController = require('../controllers/applicationController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createApplicationSchema,
  reviewApplicationSchema,
  scheduleInterviewSchema,
} = require('../validators/collaborationValidator');

const router = express.Router();

router.post(
  '/',
  protect,
  authorize('STUDENT'),
  validate(createApplicationSchema),
  applicationController.createApplication
);
router.get('/mine', protect, authorize('STUDENT'), applicationController.getMyApplications);
router.get(
  '/owner/all',
  protect,
  authorize('STUDENT', 'ORGANIZATION'),
  applicationController.getOwnerApplications
);
router.get(
  '/project/:projectId',
  protect,
  authorize('STUDENT', 'ORGANIZATION', 'ADMIN'),
  applicationController.getProjectApplications
);
router.patch(
  '/:id/withdraw',
  protect,
  authorize('STUDENT'),
  applicationController.withdrawApplication
);
router.patch(
  '/:id/status',
  protect,
  authorize('STUDENT', 'ORGANIZATION', 'ADMIN'),
  validate(reviewApplicationSchema),
  applicationController.reviewApplication
);
router.patch(
  '/:id/interview',
  protect,
  authorize('STUDENT', 'ORGANIZATION', 'ADMIN'),
  validate(scheduleInterviewSchema),
  applicationController.scheduleInterview
);

module.exports = router;
