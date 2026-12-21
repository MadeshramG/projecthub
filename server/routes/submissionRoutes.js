const express = require('express');
const submissionController = require('../controllers/submissionController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { uploadDocument } = require('../middleware/upload');
const {
  createSubmissionSchema,
  reviewSubmissionSchema,
} = require('../validators/workspaceValidator');

const router = express.Router();

router.post(
  '/',
  protect,
  uploadDocument.fields([
    { name: 'screenshots', maxCount: 6 },
    { name: 'supportingFiles', maxCount: 6 },
  ]),
  validate(createSubmissionSchema),
  submissionController.createSubmission
);

router.get('/project/:projectId', protect, submissionController.getProjectSubmissions);
router.patch(
  '/:id/review',
  protect,
  validate(reviewSubmissionSchema),
  submissionController.reviewSubmission
);

module.exports = router;
