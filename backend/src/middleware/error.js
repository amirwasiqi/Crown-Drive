import { ZodError } from 'zod';
import multer from 'multer';
import { ApiError } from '../utils/http.js';
import logger from '../utils/logger.js';

export function notFound(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`, 'NOT_FOUND'));
}

export function errorHandler(err, req, res, _next) {
  if (res.headersSent) return;

  if (err instanceof ZodError) {
    return res.status(422).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please check the highlighted fields',
        details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      },
    });
  }

  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large' : 'Upload failed';
    return res.status(400).json({ error: { code: 'UPLOAD_ERROR', message } });
  }

  if (err?.code === '23505') {
    return res.status(409).json({ error: { code: 'DUPLICATE', message: 'That record already exists' } });
  }
  if (err?.code === '23503') {
    return res.status(409).json({ error: { code: 'REFERENCE_ERROR', message: 'Related record is missing or in use' } });
  }
  if (err?.code === '22P02') {
    return res.status(400).json({ error: { code: 'BAD_ID', message: 'Invalid identifier' } });
  }

  const status = err.status || 500;
  const code = err.code || 'INTERNAL';
  const message = status >= 500 ? 'Something went wrong. Please try again.' : err.message;

  if (status >= 500) {
    logger.error('Unhandled request error', {
      path: req.originalUrl,
      method: req.method,
      message: err.message,
      stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
    });
  }

  res.status(status).json({
    error: {
      code,
      message,
      ...(err.details ? { details: err.details } : {}),
    },
  });
}
