export class ApiError extends Error {
  constructor(status, message, code = 'ERROR', details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static badRequest(message = 'Invalid request', details) {
    return new ApiError(400, message, 'BAD_REQUEST', details);
  }

  static unauthorized(message = 'Authentication required') {
    return new ApiError(401, message, 'UNAUTHORIZED');
  }

  static forbidden(message = 'You do not have permission to perform this action') {
    return new ApiError(403, message, 'FORBIDDEN');
  }

  static notFound(message = 'Resource not found') {
    return new ApiError(404, message, 'NOT_FOUND');
  }

  static conflict(message = 'Conflict', details) {
    return new ApiError(409, message, 'CONFLICT', details);
  }

  static tooMany(message = 'Too many requests') {
    return new ApiError(429, message, 'RATE_LIMITED');
  }

  static internal(message = 'Internal server error') {
    return new ApiError(500, message, 'INTERNAL');
  }
}

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export function pagination(req, defaults = { page: 1, limit: 12, max: 100 }) {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || defaults.page);
  const limit = Math.min(defaults.max, Math.max(1, Number.parseInt(req.query.limit, 10) || defaults.limit));
  return { page, limit, offset: (page - 1) * limit };
}

export function paged(rows, total, page, limit) {
  return {
    data: rows,
    meta: {
      total: Number(total) || 0,
      page,
      limit,
      pages: Math.max(1, Math.ceil((Number(total) || 0) / limit)),
    },
  };
}
