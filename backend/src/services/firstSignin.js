import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config/env.js';
import { query } from '../db/pool.js';
import logger from '../utils/logger.js';

/**
 * First-time sign-in tracking.
 * The database is the source of truth. The private JSONL file is an append-only
 * event log kept inside the backend folder and never served statically.
 */

async function appendEvent(record) {
  await fs.mkdir(config.paths.privateData, { recursive: true });
  const line = `${JSON.stringify(record)}\n`;
  // Append is atomic for small writes on modern filesystems; the DB claim below
  // guarantees only one writer per account, so no duplicates are possible.
  await fs.appendFile(config.paths.firstSignins, line, { encoding: 'utf8', mode: 0o600 });
}

function buildRecord(row, method) {
  return {
    userId: row.id,
    email: row.email,
    name: row.full_name,
    accountCreatedAt: row.created_at ? new Date(row.created_at).toISOString() : null,
    firstSignInAt: new Date(row.first_signin_at).toISOString(),
    method: method || row.auth_method || 'email',
  };
}

/**
 * Atomically claims the first sign-in for a user. Only the request that flips
 * users.first_signin_at from NULL to a timestamp wins, so concurrent logins
 * cannot create duplicate records.
 */
export async function recordFirstSignIn(userId, method = 'email') {
  const { rows } = await query(
    `UPDATE users
        SET first_signin_at = now(),
            last_login_at = now(),
            auth_method = COALESCE($2, auth_method)
      WHERE id = $1 AND first_signin_at IS NULL
      RETURNING id, email, full_name, created_at, first_signin_at, auth_method`,
    [userId, method],
  );
  if (!rows.length) return null;

  const row = rows[0];
  const record = buildRecord(row, method);

  await query(
    `INSERT INTO customer_events (user_id, event, meta, file_synced)
     VALUES ($1, 'first_signin', $2, false)`,
    [userId, JSON.stringify(record)],
  );

  try {
    await appendEvent(record);
    await query(
      `UPDATE customer_events SET file_synced = true
        WHERE user_id = $1 AND event = 'first_signin' AND file_synced = false`,
      [userId],
    );
  } catch (err) {
    logger.warn('First sign-in file write failed; queued for retry', { userId, error: err.message });
  }

  return record;
}

/** Retries any first-sign-in events whose file write previously failed. */
export async function flushPendingFirstSignIns() {
  const { rows } = await query(
    `SELECT id, user_id, meta FROM customer_events
      WHERE event = 'first_signin' AND file_synced = false
      ORDER BY created_at ASC LIMIT 200`,
  );
  if (!rows.length) return 0;

  await fs.mkdir(config.paths.privateData, { recursive: true });
  let written = 0;
  for (const row of rows) {
    try {
      const existing = await fs.readFile(config.paths.firstSignins, 'utf8').catch(() => '');
      const marker = `"userId":"${row.user_id}"`;
      if (!existing.includes(marker)) {
        const meta = typeof row.meta === 'string' ? JSON.parse(row.meta) : row.meta;
        await appendEvent(meta);
      }
      await query('UPDATE customer_events SET file_synced = true WHERE id = $1', [row.id]);
      written += 1;
    } catch (err) {
      logger.error('Failed to flush first sign-in event', { id: row.id, error: err.message });
    }
  }
  return written;
}

export async function ensurePrivateFile() {
  await fs.mkdir(config.paths.privateData, { recursive: true });
  const file = config.paths.firstSignins;
  try {
    await fs.access(file);
  } catch {
    await fs.writeFile(file, '', { encoding: 'utf8', mode: 0o600 });
  }
}

export const firstSigninPath = () => path.resolve(config.paths.firstSignins);
