const express = require('express');
const certificateController = require('../controllers/certificateController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/mine', protect, authorize('STUDENT'), certificateController.getMyCertificates);
router.get('/verify/:code', certificateController.verifyCertificate);

module.exports = router;
