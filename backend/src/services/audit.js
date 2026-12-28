import { query } from '../db/pool.js';
import logger from '../utils/logger.js';

/** Audit trail for sensitive actions. Never throws into the request path. */
export async function audit({ actorId = null, action, entity = null, entityId = null, meta = null, ip = null }) {
  try {
    await query(
      `INSERT INTO audit_logs (actor_id, action, entity, entity_id, meta, ip)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [actorId, action, entity, entityId ? String(entityId) : null, meta ? JSON.stringify(meta) : null, ip],
    );
  } catch (err) {
    logger.warn('Audit log write failed', { action, error: err.message });
  }
}

export async function notify(userId, type, title, body, meta = null) {
  if (!userId) return null;
  try {
    const { rows } = await query(
      `INSERT INTO notifications (user_id, type, title, body, meta)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [userId, type, title, body, meta ? JSON.stringify(meta) : null],
    );
    return rows[0];
  } catch (err) {
    logger.warn('Notification insert failed', { type, error: err.message });
    return null;
  }
}
