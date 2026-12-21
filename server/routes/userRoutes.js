const express = require('express');
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/me', protect, userController.getAccount);
router.patch('/me', protect, userController.updateAccount);

module.exports = router;
