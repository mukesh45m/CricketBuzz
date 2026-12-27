import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED_MIME_TO_EXT = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
};

const logosDir = path.join(env.uploadPath, 'logos');
fs.mkdirSync(logosDir, { recursive: true });

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, logosDir);
  },
  filename(_req, file, cb) {
    const ext = ALLOWED_MIME_TO_EXT[file.mimetype] || '.png';
    cb(null, `team-${crypto.randomUUID()}${ext}`);
  },
});

function imageFileFilter(_req, file, cb) {
  if (!ALLOWED_MIME_TO_EXT[file.mimetype]) {
    return cb(
      new ApiError(
        400,
        'Only PNG, JPEG, or WebP image files are allowed for team logos.',
        'INVALID_FILE_TYPE'
      )
    );
  }
  return cb(null, true);
}

const logoUpload = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: env.MAX_UPLOAD_SIZE_MB * 1024 * 1024,
    files: 1,
  },
});

export function uploadTeamLogoMiddleware(req, res, next) {
  logoUpload.single('logo')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(
          new ApiError(
            400,
            `Logo file size must not exceed ${env.MAX_UPLOAD_SIZE_MB}MB.`,
            'FILE_TOO_LARGE'
          )
        );
      }
      return next(new ApiError(400, err.message, 'UPLOAD_ERROR'));
    }
    return next(err);
  });
}
