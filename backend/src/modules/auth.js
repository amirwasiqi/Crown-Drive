import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { config, isDemoAccount } from '../config/env.js';
import { query, one, withTransaction } from '../db/pool.js';
import {
  hashPassword, verifyPassword, randomToken, sha256,
} from '../utils/crypto.js';
import { ApiError } from '../utils/http.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { authLimiter, loginLimiter } from '../middleware/rateLimit.js';
import { publicUser } from '../utils/serialize.js';
import {
  createSession, rotateSession, verifyMfaTicket, signMfaTicket,
  revokeSessionByToken, revokeSessionById, revokeAllSessions,
} from '../services/authTokens.js';
import { recordFirstSignIn } from '../services/firstSignin.js';
import { getRolePermissions } from '../services/permissions.js';
import { connectSender, authorizeSender, sendGmailAccountEmail } from '../services/gmail.js';
import { sendEmail, emailTemplates } from '../services/email.js';
import { audit, notify } from '../services/audit.js';
import { REFRESH_COOKIE, clearRefreshCookie } from '../utils/cookies.js';
import {
  registerSchema, loginSchema, forgotSchema, resetSchema, changePasswordSchema,
  verifyEmailSchema, mfaCodeSchema, mfaVerifySchema, mfaDisableSchema, updateProfileSchema,
} from '../validation/auth.js';

authenticator.options = { window: 1 };

export const authRouter = Router();

const USER_COLUMNS = `id, email, full_name, phone, avatar_url, role_key, branch_id, status,
  email_verified_at, auth_method, mfa_enabled, language, notif_email, notif_sms, notif_inapp,
  marketing_opt_in, first_signin_at, last_login_at, created_at`;

function normalizeCode(code = '') {
  return String(code).replace(/[^a-z0-9]/gi, '').toUpperCase();
}

async function findByEmail(email) {
  return one('SELECT * FROM users WHERE lower(email) = lower($1)', [email]);
}

async function finishLogin(user, req, res, method, reqMeta = {}) {
  const { accessToken } = await createSession(user, req, res);
  const first = await recordFirstSignIn(user.id, method);
  await audit({
    actorId: user.id,
    action: 'auth.login',
    entity: 'user',
    entityId: user.id,
    meta: { method, firstSignIn: Boolean(first), ...reqMeta },
    ip: req.ip,
  });
  const permissions = await getRolePermissions(user.role_key);
  return {
    user: publicUser({ ...user, first_signin_at: user.first_signin_at || new Date() }),
    accessToken,
    permissions,
    firstSignIn: Boolean(first),
    ...(!user.email_verified_at ? await sendVerification(user) : {}),
  };
}

// Only transactional account templates may use the owner's Gmail grant.
async function sendAccountEmail(message) {
  return await sendGmailAccountEmail(message) ?? sendEmail(message);
}

async function sendVerification(user) {
  const raw = randomToken(32);
  const hash = sha256(raw);
  // Serialize requests for a single address, including simultaneous sign-ins.
  const issued = await withTransaction(async (db) => {
    const { rows } = await db.query('SELECT email_verified_at FROM users WHERE id = $1 FOR UPDATE', [user.id]);
    if (rows[0]?.email_verified_at) return false;
    const result = await db.query(
      `INSERT INTO email_verifications (user_id, token_hash, expires_at)
       SELECT $1, $2, now() + interval '24 hours'
       WHERE NOT EXISTS (SELECT 1 FROM email_verifications WHERE user_id = $1
         AND used_at IS NULL AND created_at > now() - interval '60 seconds')`,
      [user.id, hash],
    );
    return result.rowCount > 0;
  });
  if (!issued) return { emailDelivery: 'recent' };
  const link = new URL('/verify-email', config.frontendUrl);
  link.searchParams.set('token', raw);
  const message = { to: user.email, ...emailTemplates.verifyEmail(user.full_name, link.href) };
  const delivery = await sendAccountEmail({ ...message, tags: [{ name: 'type', value: 'verify' }] });
  if (delivery.status === 'failed' || (delivery.status === 'mocked' && !config.demoMode)) {
    await query('UPDATE email_verifications SET used_at = now() WHERE token_hash = $1', [hash]);
    return { emailDelivery: 'failed' };
  }
  return {
    emailDelivery: delivery.status,
    ...(config.demoMode && delivery.status === 'mocked' ? { devVerificationUrl: link.href } : {}),
  };
}

async function issueEmailToken(userId, table, ttlMinutes) {
  const raw = randomToken(32);
  const expires = new Date(Date.now() + ttlMinutes * 60_000);
  await query(`UPDATE ${table} SET used_at = now() WHERE user_id = $1 AND used_at IS NULL`, [userId]);
  await query(
    `INSERT INTO ${table} (user_id, token_hash, expires_at) VALUES ($1,$2,$3)`,
    [userId, sha256(raw), expires],
  );
  return raw;
}

/* ---------------------------------------------------------------- register */
authRouter.post('/register', authLimiter, validate({ body: registerSchema }), async (req, res) => {
  const { fullName, email, password, phone, language } = req.body;
  if (isDemoAccount(email)) throw ApiError.badRequest('Please use a real email address.');
  const existing = await findByEmail(email);
  if (existing) throw ApiError.conflict('An account with this email already exists');

  const passwordHash = await hashPassword(password);
  const { rows } = await query(
    `INSERT INTO users (email, password_hash, full_name, phone, role_key, language)
     VALUES ($1,$2,$3,$4,'customer',$5) RETURNING *`,
    [email, passwordHash, fullName, phone || null, language || 'en'],
  );
  const user = rows[0];

  await notify(user.id, 'account', 'Welcome to Crown Drive', 'Your account is ready. Verify your email to unlock everything.');
  await audit({ actorId: user.id, action: 'auth.register', entity: 'user', entityId: user.id, ip: req.ip });

  const session = await finishLogin(user, req, res, 'email', { registered: true });
  res.status(201).json({ data: session });
});

/* ------------------------------------------------------------------- login */
authRouter.post('/login', loginLimiter, validate({ body: loginSchema }), async (req, res) => {
  const { email, password } = req.body;
  const user = await findByEmail(email);
  const generic = 'Invalid email or password';

  if (!user || isDemoAccount(user.email)) {
    await audit({ action: 'auth.login_failed', entity: 'user', meta: { email: sha256(email).slice(0, 12) }, ip: req.ip });
    throw ApiError.unauthorized(generic);
  }
  if (user.locked_until && new Date(user.locked_until) > new Date()) {
    throw new ApiError(429, 'Too many failed attempts. Your account is temporarily locked. Try again shortly.', 'ACCOUNT_LOCKED');
  }
  if (user.status === 'suspended' || user.status === 'deleted') {
    throw ApiError.forbidden('This account is not available. Please contact support.');
  }
  if (!user.password_hash) {
    throw ApiError.badRequest('This account uses Google sign-in. Use “Continue with Google”.');
  }

  const ok = await verifyPassword(user.password_hash, password);
  if (!ok) {
    const attempts = Number(user.failed_attempts) + 1;
    const lock = attempts >= 5 ? new Date(Date.now() + 15 * 60_000) : null;
    await query('UPDATE users SET failed_attempts = $1, locked_until = $2 WHERE id = $3', [attempts, lock, user.id]);
    await audit({ actorId: user.id, action: 'auth.login_failed', entity: 'user', entityId: user.id, meta: { attempts }, ip: req.ip });
    if (lock) {
      await sendAccountEmail({
        to: user.email,
        ...emailTemplates.securityAlert(user.full_name, 'Your account was temporarily locked after 5 failed sign-in attempts.'),
      });
      throw new ApiError(429, 'Too many failed attempts. Your account is locked for 15 minutes.', 'ACCOUNT_LOCKED');
    }
    throw ApiError.unauthorized(generic);
  }

  await query('UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = $1', [user.id]);

  if (user.mfa_enabled) {
    return res.json({ data: { mfaRequired: true, ticket: signMfaTicket(user) } });
  }

  const session = await finishLogin(user, req, res, user.auth_method || 'email');
  res.json({ data: session });
});

/* ----------------------------------------------------------------- refresh */
authRouter.post('/refresh', async (req, res) => {
  const raw = req.cookies?.[REFRESH_COOKIE];
  const { user, accessToken } = await rotateSession(raw, req, res);
  const permissions = await getRolePermissions(user.role_key);
  res.json({ data: { user: publicUser(user), accessToken, permissions } });
});

authRouter.get('/me', authenticate, async (req, res) => {
  res.json({ data: { user: publicUser(req.user), permissions: req.permissions } });
});

/* ------------------------------------------------------------------ logout */
authRouter.post('/logout', async (req, res) => {
  await revokeSessionByToken(req.cookies?.[REFRESH_COOKIE]);
  clearRefreshCookie(res);
  res.json({ data: { ok: true } });
});

authRouter.post('/logout-all', authenticate, async (req, res) => {
  await revokeAllSessions(req.user.id, null);
  clearRefreshCookie(res);
  await audit({ actorId: req.user.id, action: 'auth.logout_all', entity: 'user', entityId: req.user.id, ip: req.ip });
  res.json({ data: { ok: true } });
});

/* ------------------------------------------------------------- email verify */
authRouter.post('/verify-email', validate({ body: verifyEmailSchema }), async (req, res) => {
  const row = await one(
    `WITH redeemed AS (
        UPDATE email_verifications SET used_at = now()
        WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
        RETURNING user_id
     ) UPDATE users SET email_verified_at = now() FROM redeemed
       WHERE users.id = redeemed.user_id AND users.status = 'active' AND users.email_verified_at IS NULL
       RETURNING users.id AS user_id`,
    [sha256(req.body.token)],
  );
  if (!row) throw ApiError.badRequest('This verification link has expired or has already been used.');
  await audit({ actorId: row.user_id, action: 'auth.email_verified', entity: 'user', entityId: row.user_id, ip: req.ip });
  res.json({ data: { ok: true, message: 'Your Crown Drive account is verified.' } });
});

authRouter.post('/resend-verification', authenticate, authLimiter, async (req, res) => {
  if (req.user.email_verified_at) throw ApiError.badRequest('Your email is already verified.');
  const delivery = await sendVerification(req.user);
  res.json({ data: { ok: delivery.emailDelivery !== 'failed', ...delivery } });
});

/* ------------------------------------------------------------ forgot/reset */
authRouter.post('/forgot-password', authLimiter, validate({ body: forgotSchema }), async (req, res) => {
  const user = await findByEmail(req.body.email);
  let devResetUrl;
  if (user && !isDemoAccount(user.email) && user.status === 'active') {
    const token = await issueEmailToken(user.id, 'password_resets', 60);
    const link = `${config.frontendUrl}/reset-password?token=${token}`;
    await sendAccountEmail({ to: user.email, ...emailTemplates.resetPassword(user.full_name, link) });
    if (config.demoMode && config.email.mode !== 'live') devResetUrl = link;
    await audit({ actorId: user.id, action: 'auth.forgot_password', entity: 'user', entityId: user.id, ip: req.ip });
  }
  // Always the same response to avoid account enumeration.
  res.json({
    data: {
      ok: true,
      message: 'If an account exists for that email, a reset link has been sent.',
      ...(devResetUrl ? { devResetUrl } : {}),
    },
  });
});

authRouter.post('/reset-password', authLimiter, validate({ body: resetSchema }), async (req, res) => {
  const row = await one(
    `SELECT * FROM password_resets WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()`,
    [sha256(req.body.token)],
  );
  if (!row) throw ApiError.badRequest('This reset link is invalid or has expired.');
  const hash = await hashPassword(req.body.password);
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, row.user_id]);
  await query('UPDATE password_resets SET used_at = now() WHERE id = $1', [row.id]);
  await revokeAllSessions(row.user_id);
  const user = await one('SELECT * FROM users WHERE id = $1', [row.user_id]);
  await sendAccountEmail({ to: user.email, ...emailTemplates.securityAlert(user.full_name, 'Your Crown Drive password was changed. If this was not you, contact support immediately.') });
  await audit({ actorId: row.user_id, action: 'auth.password_reset', entity: 'user', entityId: row.user_id, ip: req.ip });
  res.json({ data: { ok: true, message: 'Password updated. Please sign in.' } });
});

authRouter.post('/change-password', authenticate, authLimiter, validate({ body: changePasswordSchema }), async (req, res) => {
  const user = await one('SELECT * FROM users WHERE id = $1', [req.user.id]);
  if (!user.password_hash) throw ApiError.badRequest('Set a password after signing in with Google.');
  const ok = await verifyPassword(user.password_hash, req.body.currentPassword);
  if (!ok) throw ApiError.badRequest('Your current password is incorrect.');
  const hash = await hashPassword(req.body.newPassword);
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, user.id]);
  await revokeAllSessions(user.id, req.sessionId);
  await sendAccountEmail({ to: user.email, ...emailTemplates.securityAlert(user.full_name, 'Your password was changed successfully.') });
  await audit({ actorId: user.id, action: 'auth.password_changed', entity: 'user', entityId: user.id, ip: req.ip });
  res.json({ data: { ok: true, message: 'Password changed' } });
});

/* ------------------------------------------------------------------ profile */
authRouter.patch('/profile', authenticate, validate({ body: updateProfileSchema }), async (req, res) => {
  const b = req.body;
  const { rows } = await query(
    `UPDATE users SET
        full_name = COALESCE($1, full_name),
        phone = COALESCE($2, phone),
        avatar_url = COALESCE($3, avatar_url),
        language = COALESCE($4, language),
        notif_email = COALESCE($5, notif_email),
        notif_sms = COALESCE($6, notif_sms),
        notif_inapp = COALESCE($7, notif_inapp),
        marketing_opt_in = COALESCE($8, marketing_opt_in)
      WHERE id = $9 RETURNING ${USER_COLUMNS}`,
    [b.fullName, b.phone, b.avatarUrl, b.language, b.notifEmail, b.notifSms, b.notifInapp, b.marketingOptIn, req.user.id],
  );
  res.json({ data: { user: publicUser(rows[0]) } });
});

/* --------------------------------------------------------------------- MFA */
authRouter.post('/mfa/setup', authenticate, authLimiter, async (req, res) => {
  if (req.user.mfa_enabled) throw ApiError.conflict('Multi-factor authentication is already enabled.');
  const user = await one('SELECT * FROM users WHERE id = $1', [req.user.id]);
  const secret = authenticator.generateSecret();
  await query(
    `INSERT INTO mfa_settings (user_id, secret, enabled) VALUES ($1,$2,false)
     ON CONFLICT (user_id) DO UPDATE SET secret = EXCLUDED.secret, enabled = false`,
    [user.id, secret],
  );
  const otpauth = authenticator.keyuri(user.email, 'Crown Drive', secret);
  const qrDataUrl = await QRCode.toDataURL(otpauth);
  res.json({ data: { secret, otpauth, qrDataUrl } });
});

authRouter.post('/mfa/enable', authenticate, authLimiter, validate({ body: mfaCodeSchema }), async (req, res) => {
  const settings = await one('SELECT * FROM mfa_settings WHERE user_id = $1', [req.user.id]);
  if (!settings) throw ApiError.badRequest('Start MFA setup first.');
  if (settings.enabled) throw ApiError.conflict('MFA is already enabled.');
  const ok = authenticator.check(req.body.code, settings.secret);
  if (!ok) throw ApiError.badRequest('That code is incorrect. Check your authenticator app and try again.');

  const codes = Array.from({ length: 10 }, () => {
    const raw = randomToken(4).toUpperCase();
    return `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
  });

  await query('UPDATE mfa_settings SET enabled = true, enrolled_at = now() WHERE user_id = $1', [req.user.id]);
  await query('UPDATE users SET mfa_enabled = true WHERE id = $1', [req.user.id]);
  await query('DELETE FROM recovery_codes WHERE user_id = $1', [req.user.id]);
  for (const code of codes) {
    await query('INSERT INTO recovery_codes (user_id, code_hash) VALUES ($1,$2)', [req.user.id, sha256(normalizeCode(code))]);
  }
  await sendAccountEmail({ to: req.user.email, ...emailTemplates.securityAlert(req.user.full_name, 'Multi-factor authentication was enabled on your account.') });
  await audit({ actorId: req.user.id, action: 'auth.mfa_enabled', entity: 'user', entityId: req.user.id, ip: req.ip });
  res.json({ data: { ok: true, recoveryCodes: codes } });
});

authRouter.post('/mfa/disable', authenticate, authLimiter, validate({ body: mfaDisableSchema }), async (req, res) => {
  const user = await one('SELECT * FROM users WHERE id = $1', [req.user.id]);
  const ok = user.password_hash ? await verifyPassword(user.password_hash, req.body.password) : false;
  if (!ok) throw ApiError.badRequest('Your password is incorrect.');
  const settings = await one('SELECT * FROM mfa_settings WHERE user_id = $1', [req.user.id]);
  if (!settings?.enabled) throw ApiError.badRequest('MFA is not enabled.');
  const codeOk = authenticator.check(req.body.code, settings.secret);
  if (!codeOk) {
    const recovery = await one(
      'SELECT * FROM recovery_codes WHERE user_id = $1 AND code_hash = $2 AND used_at IS NULL',
      [req.user.id, sha256(normalizeCode(req.body.code))],
    );
    if (!recovery) throw ApiError.badRequest('Invalid verification code.');
  }
  await query('DELETE FROM mfa_settings WHERE user_id = $1', [req.user.id]);
  await query('DELETE FROM recovery_codes WHERE user_id = $1', [req.user.id]);
  await query('UPDATE users SET mfa_enabled = false WHERE id = $1', [req.user.id]);
  await sendAccountEmail({ to: user.email, ...emailTemplates.securityAlert(user.full_name, 'Multi-factor authentication was disabled on your account.') });
  await audit({ actorId: user.id, action: 'auth.mfa_disabled', entity: 'user', entityId: user.id, ip: req.ip });
  res.json({ data: { ok: true } });
});

authRouter.post('/mfa/recovery-codes', authenticate, authLimiter, validate({ body: z.object({ password: z.string().min(1) }) }), async (req, res) => {
  const user = await one('SELECT * FROM users WHERE id = $1', [req.user.id]);
  const ok = user.password_hash ? await verifyPassword(user.password_hash, req.body.password) : false;
  if (!ok) throw ApiError.badRequest('Your password is incorrect.');
  const settings = await one('SELECT * FROM mfa_settings WHERE user_id = $1', [req.user.id]);
  if (!settings?.enabled) throw ApiError.badRequest('Enable MFA first.');
  const codes = Array.from({ length: 10 }, () => {
    const raw = randomToken(4).toUpperCase();
    return `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
  });
  await query('DELETE FROM recovery_codes WHERE user_id = $1', [user.id]);
  for (const code of codes) {
    await query('INSERT INTO recovery_codes (user_id, code_hash) VALUES ($1,$2)', [user.id, sha256(normalizeCode(code))]);
  }
  await audit({ actorId: user.id, action: 'auth.mfa_recovery_regenerated', entity: 'user', entityId: user.id, ip: req.ip });
  res.json({ data: { recoveryCodes: codes } });
});

authRouter.post('/mfa/verify', loginLimiter, validate({ body: mfaVerifySchema }), async (req, res) => {
  const payload = verifyMfaTicket(req.body.ticket);
  const user = await one('SELECT * FROM users WHERE id = $1', [payload.sub]);
  if (!user || isDemoAccount(user.email)) throw ApiError.unauthorized();
  const settings = await one('SELECT * FROM mfa_settings WHERE user_id = $1', [user.id]);
  if (!settings?.enabled) throw ApiError.badRequest('MFA is not enabled for this account.');

  let ok = authenticator.check(req.body.code, settings.secret);
  if (!ok) {
    const recovery = await one(
      'SELECT * FROM recovery_codes WHERE user_id = $1 AND code_hash = $2 AND used_at IS NULL',
      [user.id, sha256(normalizeCode(req.body.code))],
    );
    if (recovery) {
      await query('UPDATE recovery_codes SET used_at = now() WHERE id = $1', [recovery.id]);
      ok = true;
    }
  }
  if (!ok) throw ApiError.unauthorized('Invalid verification code.');

  const session = await finishLogin(user, req, res, user.auth_method || 'email', { mfa: true });
  res.json({ data: session });
});

/* ----------------------------------------------------------- Google OAuth */
authRouter.get('/providers', (_req, res) => {
  res.json({ data: { google: config.google.enabled, demoMode: config.demoMode, mfa: true } });
});

const oauthState = (nonce) => jwt.sign({ typ: 'oauth', nonce }, config.jwt.accessSecret, { expiresIn: '10m' });

authRouter.get('/gmail/connect', authLimiter, connectSender);

authRouter.get('/google', (req, res) => {
  if (!config.google.enabled) {
    return res.redirect(`${config.frontendUrl}/login?oauth=unavailable`);
  }
  const client = new OAuth2Client(config.google.clientId, config.google.clientSecret, config.google.redirectUri);
  const nonce = randomToken(16);
  const url = client.generateAuthUrl({
    access_type: 'online',
    scope: ['openid', 'email', 'profile'],
    prompt: 'select_account',
    state: oauthState(nonce),
  });
  res.redirect(url);
});

authRouter.get('/google/callback', async (req, res) => {
  if (String(req.query.state).startsWith('sender.')) return authorizeSender(req, res);
  let stage = 'google_exchange_failed';
  const fail = (code) => res.redirect(`${config.frontendUrl}/auth/callback?error=${encodeURIComponent(code)}`);
  try {
    if (!config.google.enabled) return fail('google_not_configured');
    const { code, state } = req.query;
    if (!code || !state) return fail('google_cancelled');
    let payload;
    try {
      payload = jwt.verify(String(state), config.jwt.accessSecret);
    } catch {
      return fail('google_state_invalid');
    }
    if (payload.typ !== 'oauth') return fail('google_state_invalid');

    const client = new OAuth2Client(config.google.clientId, config.google.clientSecret, config.google.redirectUri);
    const { tokens } = await client.getToken(String(code));
    stage = 'google_verification_failed';
    const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: config.google.clientId });
    const profile = ticket.getPayload();
    if (!profile?.email || !profile.email_verified) return fail('google_no_email');
    stage = 'google_account_failed';

    let user = await findByEmail(profile.email);
    if (user && (user.status !== 'active' || isDemoAccount(user.email))) return fail('account_inactive');
    if (!user) {
      const { rows } = await query(
        `INSERT INTO users (email, full_name, avatar_url, role_key, auth_method, email_verified_at, status)
         VALUES ($1,$2,$3,'customer','google',now(),'active') RETURNING *`,
        [profile.email, profile.name || profile.email.split('@')[0], profile.picture || null],
      );
      user = rows[0];
    } else {
      await query(
        `UPDATE users SET
           email_verified_at = COALESCE(email_verified_at, now()),
           avatar_url = COALESCE(avatar_url, $2),
           auth_method = 'google'
         WHERE id = $1`,
        [user.id, profile.picture || null],
      );
      user.email_verified_at = user.email_verified_at || new Date();
    }

    if (user.mfa_enabled) {
      const mfaTicket = signMfaTicket(user);
      return res.redirect(`${config.frontendUrl}/login?mfa=1&ticket=${encodeURIComponent(mfaTicket)}`);
    }

    stage = 'google_session_failed';
    await finishLogin(user, req, res, 'google');
    return res.redirect(`${config.frontendUrl}/auth/callback?status=ok`);
  } catch (err) {
    const reason = err.response?.data?.error || err.cause?.code || err.code;
    console.error('[google oauth]', stage, /^[a-z0-9_]+$/i.test(String(reason)) ? reason : 'unknown');
    if (reason === 'invalid_grant') return fail('google_expired');
    if (reason === 'invalid_client') return fail('google_not_configured');
    return fail(stage);
  }
});

