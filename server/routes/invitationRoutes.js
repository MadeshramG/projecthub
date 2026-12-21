const express = require('express');
const invitationController = require('../controllers/invitationController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createInvitationSchema,
  respondInvitationSchema,
} = require('../validators/collaborationValidator');

const router = express.Router();

router.get('/mine', protect, authorize('STUDENT'), invitationController.getMyInvitations);
router.post(
  '/',
  protect,
  authorize('STUDENT'),
  validate(createInvitationSchema),
  invitationController.createInvitation
);
router.patch(
  '/:id/respond',
  protect,
  authorize('STUDENT'),
  validate(respondInvitationSchema),
  invitationController.respondToInvitation
);

module.exports = router;
