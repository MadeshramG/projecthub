const multer = require('multer');
const path = require('path');
const ApiError = require('../utils/ApiError');

const IMAGE_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const DOC_MIME_TYPES = [
  ...IMAGE_MIME_TYPES,
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'text/markdown',
  'application/zip',
  'application/x-zip-compressed',
];

const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
const DOC_EXTENSIONS = [
  ...IMAGE_EXTENSIONS,
  '.pdf',
  '.doc',
  '.docx',
  '.txt',
  '.md',
  '.zip',
];

const createUploader = ({ allowedMimes, allowedExts, maxFileSizeBytes }) =>
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxFileSizeBytes },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      if (!allowedMimes.includes(file.mimetype) || !allowedExts.includes(ext)) {
        return cb(
          new ApiError(
            400,
            `Unsupported file type (${ext || file.mimetype}). Allowed: ${allowedExts.join(', ')}`
          )
        );
      }
      return cb(null, true);
    },
  });

const uploadImage = createUploader({
  allowedMimes: IMAGE_MIME_TYPES,
  allowedExts: IMAGE_EXTENSIONS,
  maxFileSizeBytes: 5 * 1024 * 1024,
});

const uploadDocument = createUploader({
  allowedMimes: DOC_MIME_TYPES,
  allowedExts: DOC_EXTENSIONS,
  maxFileSizeBytes: 10 * 1024 * 1024,
});

module.exports = {
  uploadImage,
  uploadDocument,
};
