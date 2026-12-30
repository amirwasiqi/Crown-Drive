import { config } from '../config/env.js';
import { usesResendTestDomain } from './email.js';
import { onlineProviders } from './payments.js';
import { one, query } from '../db/pool.js';

export async function getSetting(key, fallback = null) {
  const row = await one('SELECT value FROM company_settings WHERE key = $1', [key]);
  return row ? row.value : fallback;
}

export async function getSettings() {
  const { rows } = await query('SELECT key, value FROM company_settings');
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function setSetting(key, value) {
  await query(
    `INSERT INTO company_settings (key, value) VALUES ($1,$2)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
    [key, JSON.stringify(value)],
  );
}

export async function getPublicSettings() {
  const s = await getSettings();
  return {
    brand: s.brand || { name: 'Crown Drive', tagline: 'Drive the Extraordinary' },
    paymentProviders: onlineProviders(),
    paymentsMode: config.payments.mode,
    customerEmailEnabled: config.email.mode === 'live' && Boolean(config.email.resendKey) && !usesResendTestDomain(),
    social: s.social || {},
    rental: s.rental || {},
    shop: s.shop || {},
    taxes: s.taxes || { rate: 0.0825, label: 'Sales tax' },
    termsVersion: s.termsVersion || 'v1',
  };
}
