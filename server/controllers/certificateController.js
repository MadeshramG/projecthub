const CompletionCertificate = require('../models/CompletionCertificate');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

exports.getMyCertificates = asyncHandler(async (req, res) => {
  const certificates = await CompletionCertificate.find({ student: req.user._id })
    .populate('project', 'title category duration')
    .sort({ issuedAt: -1 });

  return sendSuccess(res, 200, 'Certificates retrieved', { certificates });
});

exports.verifyCertificate = asyncHandler(async (req, res) => {
  const code = (req.params.code || '').trim().toUpperCase();
  if (!code) {
    throw new ApiError(400, 'Certificate verification code is required.');
  }

  const certificate = await CompletionCertificate.findOne({ certificateCode: code })
    .populate('project', 'title category duration projectType')
    .populate('student', 'name');

  if (!certificate) {
    throw new ApiError(404, 'No verified certificate matches this code.');
  }

  return sendSuccess(res, 200, 'Certificate verified successfully', {
    valid: true,
    certificate,
  });
});
