const express = require('express');
const projectController = require('../controllers/projectController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { uploadImage } = require('../middleware/upload');
const {
  createProjectSchema,
  updateProjectSchema,
  updateProjectStatusSchema,
} = require('../validators/projectValidator');

const router = express.Router();

router.get('/stats/public', projectController.getPublicStats);
router.get(
  '/recommendations/for-me',
  protect,
  authorize('STUDENT'),
  projectController.getRecommendedProjects
);
router.get('/mine', protect, authorize('STUDENT', 'ORGANIZATION'), projectController.getMyProjects);
router.get('/bookmarks', protect, projectController.getBookmarkedProjects);

router.get('/', optionalAuth, projectController.getProjects);
router.get('/:id', optionalAuth, projectController.getProjectById);

router.post(
  '/',
  protect,
  authorize('STUDENT', 'ORGANIZATION'),
  validate(createProjectSchema),
  projectController.createProject
);
router.put(
  '/:id',
  protect,
  authorize('STUDENT', 'ORGANIZATION', 'ADMIN'),
  validate(updateProjectSchema),
  projectController.updateProject
);
router.patch(
  '/:id/status',
  protect,
  authorize('STUDENT', 'ORGANIZATION', 'ADMIN'),
  validate(updateProjectStatusSchema),
  projectController.updateProjectStatus
);
router.delete(
  '/:id',
  protect,
  authorize('STUDENT', 'ORGANIZATION', 'ADMIN'),
  projectController.deleteProject
);
router.post(
  '/:id/banner',
  protect,
  authorize('STUDENT', 'ORGANIZATION', 'ADMIN'),
  uploadImage.single('banner'),
  projectController.uploadBanner
);
router.post('/:id/bookmark', protect, projectController.toggleBookmark);

module.exports = router;
