const express = require('express');
const organizationController = require('../controllers/organizationController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { uploadImage, uploadDocument } = require('../middleware/upload');
const {
  updateOrganizationProfileSchema,
  verificationRequestSchema,
} = require('../validators/profileValidator');

const router = express.Router();

router.get('/me', protect, authorize('ORGANIZATION'), organizationController.getMyOrganization);
router.put(
  '/me',
  protect,
  authorize('ORGANIZATION'),
  validate(updateOrganizationProfileSchema),
  organizationController.updateMyOrganization
);
router.post(
  '/me/logo',
  protect,
  authorize('ORGANIZATION'),
  uploadImage.single('logo'),
  organizationController.uploadLogo
);
router.post(
  '/me/verification-request',
  protect,
  authorize('ORGANIZATION'),
  uploadDocument.array('documents', 5),
  validate(verificationRequestSchema),
  organizationController.requestVerification
);

router.get(
  '/shortlist',
  protect,
  authorize('ORGANIZATION'),
  organizationController.getMyShortlist
);
router.post(
  '/shortlist/:studentUserId',
  protect,
  authorize('ORGANIZATION'),
  organizationController.toggleShortlistStudent
);
router.post(
  '/shortlist/:studentUserId/invite',
  protect,
  authorize('ORGANIZATION'),
  organizationController.inviteShortlistedStudent
);

router.get('/', organizationController.listOrganizations);
router.get('/:id', organizationController.getOrganizationById);

module.exports = router;
