import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { config } from '../config/env.js';
import { randomToken } from '../utils/crypto.js';
import { ApiError } from '../utils/http.js';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
const DOC_TYPES = [...IMAGE_TYPES, 'application/pdf'];

function makeStorage(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, dir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '') || '.bin';
      cb(null, `${Date.now()}-${randomToken(8)}${ext}`);
    },
  });
}

function filter(allowed) {
  return (_req, file, cb) => {
    if (!allowed.includes(file.mimetype)) {
      return cb(ApiError.badRequest('Unsupported file type. Upload a JPG, PNG, WEBP, AVIF or PDF.'));
    }
    cb(null, true);
  };
}

export const uploadPublicImage = multer({
  storage: makeStorage(config.paths.publicUploads),
  limits: { fileSize: 6 * 1024 * 1024, files: 8 },
  fileFilter: filter(IMAGE_TYPES),
});

export const uploadPrivateDocument = multer({
  storage: makeStorage(config.paths.privateUploads),
  limits: { fileSize: 10 * 1024 * 1024, files: 4 },
  fileFilter: filter(DOC_TYPES),
});

export function publicUrl(file) {
  return `/uploads/public/${file.filename}`;
}

export function privateRelativePath(file) {
  return path.basename(file.path);
}
