const express = require('express');
const studentController = require('../controllers/studentController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { uploadImage } = require('../middleware/upload');
const { updateStudentProfileSchema } = require('../validators/profileValidator');

const router = express.Router();

router.get('/me', protect, authorize('STUDENT'), studentController.getMyProfile);
router.put(
  '/me',
  protect,
  authorize('STUDENT'),
  validate(updateStudentProfileSchema),
  studentController.updateMyProfile
);
router.post(
  '/me/avatar',
  protect,
  authorize('STUDENT'),
  uploadImage.single('avatar'),
  studentController.uploadAvatar
);

router.get('/leaderboard', studentController.getLeaderboard);
router.get('/portfolio/:slug', optionalAuth, studentController.getPublicPortfolio);
router.get('/', optionalAuth, studentController.listStudents);
router.get('/:id', optionalAuth, studentController.getStudentById);

module.exports = router;
