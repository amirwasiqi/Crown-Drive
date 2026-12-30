import { Router } from 'express';
import { config } from '../config/env.js';
import { query, one } from '../db/pool.js';
import { hashPassword, timingSafeEqual } from '../utils/crypto.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { setupSchema } from '../validation/auth.js';
import { createSession } from '../services/authTokens.js';
import { recordFirstSignIn } from '../services/firstSignin.js';
import { audit } from '../services/audit.js';
import { publicUser } from '../utils/serialize.js';
import { ApiError } from '../utils/http.js';

export const setupRouter = Router();

async function superAdminCount() {
  const row = await one(
    `SELECT count(*)::int AS n FROM users WHERE role_key = 'super_admin' AND status <> 'deleted'`,
  );
  return row.n;
}

setupRouter.get('/status', async (_req, res) => {
  const count = await superAdminCount();
  res.json({
    data: {
      needsSetup: count === 0,
      requiresSetupToken: count === 0 && config.isProd,
      demoMode: config.demoMode,
      googleEnabled: config.google.enabled,
      paymentsMode: config.payments.mode,
      emailMode: config.email.mode,
      smsMode: config.sms.mode,
      version: '1.0.0',
    },
  });
});

setupRouter.post('/super-admin', authLimiter, validate({ body: setupSchema }), async (req, res) => {
  if (config.isProd && (config.setupToken.length < 32 || !timingSafeEqual(config.setupToken, req.get('X-Setup-Token') || ''))) {
    throw ApiError.forbidden('A valid private setup code is required.');
  }
  const count = await superAdminCount();
  if (count > 0) throw ApiError.forbidden('Setup has already been completed.');

  const existing = await one('SELECT id FROM users WHERE lower(email) = lower($1)', [req.body.email]);
  if (existing) throw ApiError.conflict('That email is already registered.');

  const hash = await hashPassword(req.body.password);
  const { rows } = await query(
    `INSERT INTO users (email, password_hash, full_name, role_key, status, email_verified_at)
     VALUES ($1,$2,$3,'super_admin','active',now()) RETURNING *`,
    [req.body.email, hash, req.body.fullName],
  );
  const user = rows[0];
  await query(
    `INSERT INTO company_settings (key, value) VALUES ('setup', $1)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [JSON.stringify({ completedAt: new Date().toISOString(), owner: user.email })],
  );
  const { accessToken } = await createSession(user, req, res);
  await recordFirstSignIn(user.id, 'email');
  await audit({ actorId: user.id, action: 'setup.super_admin_created', entity: 'user', entityId: user.id, ip: req.ip });
  res.status(201).json({ data: { user: publicUser(user), accessToken } });
});
