const express = require('express');
const milestoneController = require('../controllers/milestoneController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { uploadDocument } = require('../middleware/upload');
const {
  createMilestoneSchema,
  updateMilestoneSchema,
  reviewMilestoneSchema,
} = require('../validators/workspaceValidator');

const router = express.Router();

router.post(
  '/',
  protect,
  validate(createMilestoneSchema),
  milestoneController.createMilestone
);
router.put(
  '/:id',
  protect,
  validate(updateMilestoneSchema),
  milestoneController.updateMilestone
);
router.delete('/:id', protect, milestoneController.deleteMilestone);
router.post(
  '/:id/submit',
  protect,
  uploadDocument.array('attachments', 5),
  milestoneController.submitMilestoneWork
);
router.patch(
  '/:id/review',
  protect,
  validate(reviewMilestoneSchema),
  milestoneController.reviewMilestone
);

module.exports = router;
