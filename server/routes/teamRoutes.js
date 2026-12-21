const express = require('express');
const teamController = require('../controllers/teamController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createTeamSchema,
  updateTeamSchema,
  assignRoleSchema,
} = require('../validators/collaborationValidator');

const router = express.Router();

router.get('/mine', protect, authorize('STUDENT'), teamController.getMyTeams);
router.get('/', protect, teamController.listTeams);
router.get('/:id', protect, teamController.getTeamById);
router.post(
  '/',
  protect,
  authorize('STUDENT'),
  validate(createTeamSchema),
  teamController.createTeam
);
router.put(
  '/:id',
  protect,
  authorize('STUDENT'),
  validate(updateTeamSchema),
  teamController.updateTeam
);
router.patch(
  '/:id/members/:memberId/role',
  protect,
  authorize('STUDENT'),
  validate(assignRoleSchema),
  teamController.assignMemberRole
);
router.delete('/:id/leave', protect, authorize('STUDENT'), teamController.leaveTeam);
router.delete(
  '/:id/members/:memberId',
  protect,
  authorize('STUDENT'),
  teamController.removeMember
);
router.delete('/:id', protect, authorize('STUDENT'), teamController.deleteTeam);

module.exports = router;
