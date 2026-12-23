const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('../utils/AppError');

const isServerless = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
const uploadDir = path.join(__dirname, '..', 'uploads', 'temples');

if (!isServerless) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const storage = isServerless
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (_req, _file, cb) => {
        cb(null, uploadDir);
      },
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.jpg';
        const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
        cb(null, `temple-${uniqueSuffix}${safeExt}`);
      },
    });

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_MIME_TYPES.has(file.mimetype) && ALLOWED_EXTENSIONS.has(ext)) {
    return cb(null, true);
  }
  return cb(
    new AppError('Invalid file type. Only JPG, JPEG, PNG, and WEBP images are allowed.', 400),
    false
  );
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 4 * 1024 * 1024, // 4 MB max per image
    files: 5, // Maximum 5 images per request
  },
});

/**
 * Converts Multer uploaded files into URL paths (local disk) or inline Data URIs (serverless).
 */
const mapUploadedFilesToUrls = (files) => {
  if (!Array.isArray(files) || files.length === 0) return [];
  return files
    .map((file) => {
      if (file.filename) {
        return `/uploads/temples/${file.filename}`;
      }
      if (file.buffer) {
        const mime = file.mimetype || 'image/jpeg';
        return `data:${mime};base64,${file.buffer.toString('base64')}`;
      }
      return '';
    })
    .filter(Boolean);
};

module.exports = {
  uploadTempleImages: upload.array('images', 5),
  mapUploadedFilesToUrls,
};
