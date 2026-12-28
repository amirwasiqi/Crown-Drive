/**
 * Bootstrap a Super Admin without the web wizard.
 *
 * Usage:
 *   ADMIN_EMAIL=owner@example.com ADMIN_PASSWORD='StrongPass1' ADMIN_NAME='Owner' npm run seed:admin
 *
 * The password is never stored in source control. If ADMIN_PASSWORD is omitted
 * a strong temporary password is generated and printed once.
 */
import crypto from 'node:crypto';
import { pool, query, one } from './pool.js';
import { hashPassword } from '../utils/crypto.js';
import { recordFirstSignIn } from '../services/firstSignin.js';
import { ensurePrivateFile } from '../services/firstSignin.js';

function strongPassword() {
  return `CrownDrive-${crypto.randomBytes(6).toString('base64url')}A1!`;
}

const email = (process.env.ADMIN_EMAIL || process.argv[2] || '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || process.argv[3] || strongPassword();
const fullName = process.env.ADMIN_NAME || process.argv[4] || 'Crown Drive Owner';

if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error('Provide ADMIN_EMAIL (or first CLI argument) with a valid email address.');
  process.exit(1);
}
if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
  console.error('ADMIN_PASSWORD must be at least 8 characters and include a letter and a number.');
  process.exit(1);
}

async function main() {
  const role = await one(`SELECT key FROM roles WHERE key = 'super_admin'`);
  if (!role) {
    console.error('Roles are missing. Run `npm run seed` first.');
    process.exit(1);
  }
  await ensurePrivateFile();
  const existing = await one('SELECT * FROM users WHERE lower(email) = lower($1)', [email]);
  let user;
  if (existing) {
    await query(
      `UPDATE users SET role_key = 'super_admin', status = 'active', email_verified_at = COALESCE(email_verified_at, now()),
         password_hash = $2, full_name = $3 WHERE id = $1`,
      [existing.id, await hashPassword(password), fullName],
    );
    user = { ...existing, full_name: fullName };
    console.log(`✓ Existing account ${email} promoted to Super Admin and password updated.`);
  } else {
    const { rows } = await query(
      `INSERT INTO users (email, password_hash, full_name, role_key, status, email_verified_at)
       VALUES ($1,$2,$3,'super_admin','active',now()) RETURNING *`,
      [email, await hashPassword(password), fullName],
    );
    user = rows[0];
    console.log(`✓ Super Admin created: ${email}`);
  }
  await recordFirstSignIn(user.id, 'seed');
  if (!process.env.ADMIN_PASSWORD && !process.argv[3]) {
    console.log(`Temporary password: ${password}`);
    console.log('Change it after signing in.');
  }
  await pool.end();
}

main().catch(async (err) => {
  console.error('✖ seed:admin failed:', err.message);
  await pool.end().catch(() => {});
  process.exit(1);
});
