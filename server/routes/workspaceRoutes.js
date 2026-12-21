const express = require('express');
const workspaceController = require('../controllers/workspaceController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { uploadDocument } = require('../middleware/upload');
const {
  updateWorkspaceSchema,
  addWorkspaceUpdateSchema,
} = require('../validators/workspaceValidator');

const router = express.Router();

router.get('/mine', protect, workspaceController.getMyWorkspaces);
router.get('/:id', protect, workspaceController.getWorkspaceDetail);
router.patch(
  '/:id',
  protect,
  validate(updateWorkspaceSchema),
  workspaceController.updateWorkspace
);
router.post(
  '/:id/updates',
  protect,
  validate(addWorkspaceUpdateSchema),
  workspaceController.addWorkspaceUpdate
);
router.post(
  '/:id/attachments',
  protect,
  uploadDocument.single('file'),
  workspaceController.uploadWorkspaceAttachment
);

module.exports = router;
