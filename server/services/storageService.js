const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const ApiError = require('../utils/ApiError');

const UPLOADS_ROOT = path.resolve(__dirname, '../uploads');

const sanitizeFolder = (folder = 'general') => {
  const clean = folder.replace(/[^a-zA-Z0-9_-]/g, '');
  return clean || 'general';
};

const uploadToCloudinary = (buffer, folder, originalname) => {
  return new Promise((resolve, reject) => {
    const ext = path.extname(originalname || '').toLowerCase();
    const isImage = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext);

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `projecthub/${folder}`,
        resource_type: isImage ? 'image' : 'raw',
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve({
          name: originalname,
          url: result.secure_url,
          publicId: result.public_id,
          storageType: 'cloudinary',
          fileType: result.format || ext.replace('.', ''),
          size: result.bytes || buffer.length,
        });
      }
    );
    stream.end(buffer);
  });
};

const saveToLocalDisk = async (file, folder) => {
  const safeFolder = sanitizeFolder(folder);
  const targetDir = path.join(UPLOADS_ROOT, safeFolder);
  await fs.promises.mkdir(targetDir, { recursive: true });

  const ext = path.extname(file.originalname || '').toLowerCase();
  const filename = `${Date.now()}-${crypto.randomUUID()}${ext}`;
  const fullPath = path.join(targetDir, filename);

  await fs.promises.writeFile(fullPath, file.buffer);

  return {
    name: file.originalname,
    url: `/uploads/${safeFolder}/${filename}`,
    publicId: `${safeFolder}/${filename}`,
    storageType: 'local',
    fileType: file.mimetype || ext.replace('.', ''),
    size: file.size || file.buffer.length,
  };
};

const persistUploadedFile = async (file, folder = 'general') => {
  if (!file || !file.buffer) {
    throw new ApiError(400, 'No file payload provided.');
  }

  try {
    if (isCloudinaryConfigured) {
      return await uploadToCloudinary(file.buffer, sanitizeFolder(folder), file.originalname);
    }
    return await saveToLocalDisk(file, folder);
  } catch (err) {
    console.error('[Storage Service Error]', err);
    throw new ApiError(500, 'Failed to store uploaded file.');
  }
};

const persistMultipleFiles = async (files = [], folder = 'general') => {
  if (!Array.isArray(files) || files.length === 0) return [];
  const results = [];
  for (const file of files) {
    results.push(await persistUploadedFile(file, folder));
  }
  return results;
};

module.exports = {
  persistUploadedFile,
  persistMultipleFiles,
  isCloudinaryConfigured,
};
