import jwt from 'jsonwebtoken';
import { config, isDemoAccount } from '../config/env.js';
import { query, one } from '../db/pool.js';
import { randomToken, sha256 } from '../utils/crypto.js';
import { setRefreshCookie, clearRefreshCookie } from '../utils/cookies.js';
import { ApiError } from '../utils/http.js';

export function signAccess(user, sessionId) {
  return jwt.sign(
    { sub: user.id, role: user.role_key, sid: sessionId, typ: 'access' },
    config.jwt.accessSecret,
    { expiresIn: config.jwt.accessTtl },
  );
}

export function signMfaTicket(user) {
  return jwt.sign({ sub: user.id, typ: 'mfa' }, config.jwt.accessSecret, { expiresIn: '10m' });
}

export function verifyMfaTicket(ticket) {
  try {
    const payload = jwt.verify(ticket, config.jwt.accessSecret);
    if (payload.typ !== 'mfa') throw new Error('bad type');
    return payload;
  } catch {
    throw new ApiError(401, 'MFA challenge expired. Please sign in again.', 'MFA_TICKET_INVALID');
  }
}

export async function createSession(user, req, res) {
  const raw = randomToken(48);
  const hash = sha256(raw);
  const maxAgeMs = config.jwt.refreshDays * 86_400_000;
  const expiresAt = new Date(Date.now() + maxAgeMs);
  const { rows } = await query(
    `INSERT INTO sessions (user_id, refresh_token_hash, user_agent, ip, expires_at)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [user.id, hash, (req.headers['user-agent'] || '').slice(0, 400) || null, req.ip || null, expiresAt],
  );
  const sessionId = rows[0].id;
  setRefreshCookie(res, raw, maxAgeMs);
  await query('UPDATE users SET last_login_at = now() WHERE id = $1', [user.id]);
  return { sessionId, accessToken: signAccess(user, sessionId) };
}

export async function rotateSession(rawToken, req, res) {
  if (!rawToken) throw ApiError.unauthorized('No active session');
  const hash = sha256(rawToken);
  const session = await one(
    `SELECT s.*, u.id AS u_id, u.email, u.full_name, u.role_key, u.status, u.language,
            u.mfa_enabled, u.avatar_url, u.email_verified_at, u.created_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.refresh_token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > now()`,
    [hash],
  );
  if (!session) {
    clearRefreshCookie(res);
    throw ApiError.unauthorized('Session expired. Please sign in again.');
  }
  if (isDemoAccount(session.email) || session.status !== 'active') {
    clearRefreshCookie(res);
    throw ApiError.forbidden('Account is not active');
  }

  const nextRaw = randomToken(48);
  const nextHash = sha256(nextRaw);
  const maxAgeMs = config.jwt.refreshDays * 86_400_000;
  const expiresAt = new Date(Date.now() + maxAgeMs);
  await query(
    `UPDATE sessions SET refresh_token_hash = $1, last_used_at = now(), expires_at = $2, ip = $3
      WHERE id = $4`,
    [nextHash, expiresAt, req.ip || null, session.id],
  );
  setRefreshCookie(res, nextRaw, maxAgeMs);
  const user = {
    id: session.u_id, email: session.email, full_name: session.full_name,
    role_key: session.role_key, status: session.status, language: session.language,
    mfa_enabled: session.mfa_enabled, avatar_url: session.avatar_url,
    email_verified_at: session.email_verified_at, created_at: session.created_at,
  };
  return { user, sessionId: session.id, accessToken: signAccess(user, session.id) };
}

export async function revokeSessionByToken(rawToken) {
  if (!rawToken) return;
  await query('UPDATE sessions SET revoked_at = now() WHERE refresh_token_hash = $1 AND revoked_at IS NULL', [sha256(rawToken)]);
}

export async function revokeSessionById(sessionId, userId) {
  if (!sessionId) return;
  await query('UPDATE sessions SET revoked_at = now() WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL', [sessionId, userId]);
}

export async function revokeAllSessions(userId, exceptSessionId = null) {
  await query(
    `UPDATE sessions SET revoked_at = now()
      WHERE user_id = $1 AND revoked_at IS NULL AND ($2::uuid IS NULL OR id <> $2)`,
    [userId, exceptSessionId],
  );
}
