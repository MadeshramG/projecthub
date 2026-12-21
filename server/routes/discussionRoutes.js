const express = require('express');
const discussionController = require('../controllers/discussionController');
const { protect, optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/project/:projectId', optionalAuth, discussionController.getProjectQA);
router.post('/project/:projectId', protect, discussionController.postProjectQA);
router.patch('/:id/pin', protect, discussionController.togglePinMessage);
router.delete('/:id', protect, discussionController.deleteMessage);

router.get('/workspace/:workspaceId', protect, discussionController.getWorkspaceChat);
router.post('/workspace/:workspaceId', protect, discussionController.postWorkspaceChat);

module.exports = router;
