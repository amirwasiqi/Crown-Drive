import jwt from 'jsonwebtoken';
import { config, isDemoAccount } from '../config/env.js';
import { one } from '../db/pool.js';
import { getRolePermissions } from '../services/permissions.js';
import { ApiError } from '../utils/http.js';

const BEARER = /^Bearer\s+(.+)$/i;

async function resolveUser(token) {
  let payload;
  try {
    payload = jwt.verify(token, config.jwt.accessSecret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') throw new ApiError(401, 'Session expired, please refresh', 'TOKEN_EXPIRED');
    throw ApiError.unauthorized('Invalid authentication token');
  }
  if (payload.typ !== 'access' || !payload.sid) throw ApiError.unauthorized('An access token is required');
  const user = await one(
    `SELECT id, email, full_name, phone, avatar_url, role_key, status, email_verified_at,
            mfa_enabled, language, first_signin_at, created_at
       FROM users WHERE id = $1`,
    [payload.sub],
  );
  if (!user) throw ApiError.unauthorized('Account no longer exists');
  if (isDemoAccount(user.email) || user.status !== 'active') throw ApiError.forbidden('Account is not active');
  return { user, payload };
}

export async function authenticate(req, _res, next) {
  const header = req.headers.authorization || '';
  const match = header.match(BEARER);
  if (!match) throw ApiError.unauthorized('Authentication required');
  const { user, payload } = await resolveUser(match[1]);
  req.user = user;
  req.sessionId = payload.sid || null;
  req.permissions = await getRolePermissions(user.role_key);
  next();
}

export async function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const match = header.match(BEARER);
  if (!match) return next();
  try {
    const { user, payload } = await resolveUser(match[1]);
    req.user = user;
    req.sessionId = payload.sid || null;
    req.permissions = await getRolePermissions(user.role_key);
  } catch {
    req.user = null;
  }
  next();
}

export function requirePermission(...needed) {
  return (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    const perms = req.permissions || [];
    if (perms.includes('*')) return next();
    const ok = needed.every((p) => perms.includes(p));
    if (!ok) return next(ApiError.forbidden());
    next();
  };
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role_key)) return next(ApiError.forbidden());
    next();
  };
}

export const STAFF_ROLES = [
  'super_admin', 'admin', 'branch_manager', 'fleet_manager', 'sales_manager',
  'rental_manager', 'finance_manager', 'support', 'employee',
];

export function requireStaff(req, _res, next) {
  if (!req.user) return next(ApiError.unauthorized());
  if (!STAFF_ROLES.includes(req.user.role_key)) return next(ApiError.forbidden('Staff access required'));
  next();
}
