import { Router } from 'express';
import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';
import { query, one } from '../db/pool.js';
import { authenticate, optionalAuth, requireStaff } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError } from '../utils/http.js';
import { config } from '../config/env.js';
import { audit } from '../services/audit.js';
import { uploadPublicImage, uploadPrivateDocument, publicUrl } from '../middleware/upload.js';

export const accountRouter = Router();

const round = (n) => Math.round((Number(n) || 0) * 100) / 100;

/* ---------------------------------------------------------------- dashboard */
accountRouter.get('/dashboard', authenticate, async (req, res) => {
  const userId = req.user.id;
  const [reservations, orders, salesOrders, favorites, notifications, spend, recentReservations, recentOrders] = await Promise.all([
    query(
      `SELECT
         count(*)::int AS total,
         count(*) FILTER (WHERE status IN ('confirmed','ready_for_pickup','active'))::int AS upcoming,
         count(*) FILTER (WHERE status = 'completed')::int AS completed
       FROM reservations WHERE user_id = $1`,
      [userId],
    ),
    query('SELECT count(*)::int AS total FROM product_orders WHERE user_id = $1', [userId]),
    query('SELECT count(*)::int AS total FROM sales_orders WHERE user_id = $1', [userId]),
    query('SELECT count(*)::int AS total FROM favorites WHERE user_id = $1', [userId]),
    query('SELECT count(*)::int AS total FROM notifications WHERE user_id = $1 AND read_at IS NULL', [userId]),
    query(
      `SELECT coalesce(sum(amount),0) AS total FROM payments WHERE user_id = $1 AND status = 'paid'`,
      [userId],
    ),
    query(
      `SELECT r.*, v.make, v.model, v.year, v.main_image, v.slug AS vehicle_slug
         FROM reservations r JOIN vehicles v ON v.id = r.vehicle_id
        WHERE r.user_id = $1 ORDER BY r.created_at DESC LIMIT 4`,
      [userId],
    ),
    query('SELECT * FROM product_orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 4', [userId]),
  ]);

  res.json({
    data: {
      stats: {
        reservations: reservations.rows[0].total,
        upcoming_reservations: reservations.rows[0].upcoming,
        completed_rentals: reservations.rows[0].completed,
        orders: orders.rows[0].total,
        vehicle_orders: salesOrders.rows[0].total,
        favorites: favorites.rows[0].total,
        unread_notifications: notifications.rows[0].total,
        total_spend: round(spend.rows[0].total),
      },
      recent_reservations: recentReservations.rows,
      recent_orders: recentOrders.rows,
    },
  });
});

/* ----------------------------------------------------------------- favorites */
accountRouter.get('/favorites', authenticate, async (req, res) => {
  const { rows } = await query(
    `SELECT v.id, v.slug, v.make, v.model, v.year, v.category, v.main_image, v.images,
            v.rental_price_daily, v.sale_price, v.available_for_rent, v.available_for_sale,
            v.rating, v.seats, v.transmission, v.fuel_type, f.created_at AS favorited_at
       FROM favorites f JOIN vehicles v ON v.id = f.vehicle_id
      WHERE f.user_id = $1 ORDER BY f.created_at DESC`,
    [req.user.id],
  );
  res.json({ data: rows });
});

accountRouter.post('/favorites/:vehicleId', authenticate, validate({ params: z.object({ vehicleId: z.string().uuid() }) }), async (req, res) => {
  const vehicle = await one('SELECT id FROM vehicles WHERE id = $1', [req.p.vehicleId]);
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  await query('INSERT INTO favorites (user_id, vehicle_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [req.user.id, req.p.vehicleId]);
  res.status(201).json({ data: { ok: true, favorite: true } });
});

accountRouter.delete('/favorites/:vehicleId', authenticate, validate({ params: z.object({ vehicleId: z.string().uuid() }) }), async (req, res) => {
  await query('DELETE FROM favorites WHERE user_id = $1 AND vehicle_id = $2', [req.user.id, req.p.vehicleId]);
  res.json({ data: { ok: true, favorite: false } });
});

/* ------------------------------------------------------------- notifications */
accountRouter.get('/notifications', authenticate, async (req, res) => {
  const unreadOnly = req.query.unread === 'true';
  const { rows } = await query(
    `SELECT * FROM notifications WHERE user_id = $1 ${unreadOnly ? 'AND read_at IS NULL' : ''}
      ORDER BY created_at DESC LIMIT 100`,
    [req.user.id],
  );
  res.json({ data: rows });
});

accountRouter.patch('/notifications/:id/read', authenticate, validate({ params: z.object({ id: z.string().uuid() }) }), async (req, res) => {
  await query('UPDATE notifications SET read_at = now() WHERE id = $1 AND user_id = $2', [req.p.id, req.user.id]);
  res.json({ data: { ok: true } });
});

accountRouter.post('/notifications/read-all', authenticate, async (req, res) => {
  await query('UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL', [req.user.id]);
  res.json({ data: { ok: true } });
});

accountRouter.delete('/notifications/:id', authenticate, validate({ params: z.object({ id: z.string().uuid() }) }), async (req, res) => {
  await query('DELETE FROM notifications WHERE id = $1 AND user_id = $2', [req.p.id, req.user.id]);
  res.json({ data: { ok: true } });
});

/* ---------------------------------------------------------------- driver ID */
accountRouter.get('/driver', authenticate, async (req, res) => {
  let driver = await one('SELECT * FROM drivers WHERE user_id = $1', [req.user.id]);
  if (!driver) {
    const { rows } = await query('INSERT INTO drivers (user_id) VALUES ($1) RETURNING *', [req.user.id]);
    driver = rows[0];
  }
  const { rows: documents } = await query(
    `SELECT id, type, status, uploaded_at, file_path FROM driver_documents WHERE driver_id = $1 ORDER BY uploaded_at DESC`,
    [driver.id],
  );
  res.json({ data: { driver, documents: documents.map(({ file_path, ...d }) => d) } });
});

accountRouter.put('/driver', authenticate, validate({
  body: z.object({
    licenseNumber: z.string().trim().min(3).max(60),
    licenseRegion: z.string().trim().min(2).max(80),
    licenseExpiresAt: z.string().trim().min(4).max(20),
    dateOfBirth: z.string().trim().min(4).max(20).optional(),
    address: z.object({
      line1: z.string().trim().max(200).optional(),
      city: z.string().trim().max(120).optional(),
      state: z.string().trim().max(80).optional(),
      zip: z.string().trim().max(20).optional(),
    }).optional(),
  }),
}), async (req, res) => {
  const b = req.body;
  await query(
    `INSERT INTO drivers (user_id, license_number, license_region, license_expires_at, date_of_birth, address, status)
     VALUES ($1,$2,$3,$4,$5,$6,'pending')
     ON CONFLICT (user_id) DO UPDATE SET license_number = EXCLUDED.license_number,
       license_region = EXCLUDED.license_region, license_expires_at = EXCLUDED.license_expires_at,
       date_of_birth = COALESCE(EXCLUDED.date_of_birth, drivers.date_of_birth),
       address = COALESCE(EXCLUDED.address, drivers.address),
       status = CASE WHEN drivers.status = 'verified' THEN 'verified' ELSE 'pending' END`,
    [req.user.id, b.licenseNumber, b.licenseRegion, b.licenseExpiresAt, b.dateOfBirth || null,
      b.address ? JSON.stringify(b.address) : null],
  );
  await audit({ actorId: req.user.id, action: 'driver.updated', entity: 'driver', entityId: req.user.id, ip: req.ip });
  res.json({ data: { driver: await one('SELECT * FROM drivers WHERE user_id = $1', [req.user.id]) } });
});

accountRouter.post('/driver/documents', authenticate, uploadPrivateDocument.array('files', 4), async (req, res) => {
  if (!req.files?.length) throw ApiError.badRequest('Select at least one file to upload');
  const driver = await one('SELECT * FROM drivers WHERE user_id = $1', [req.user.id]);
  if (!driver) throw ApiError.badRequest('Save your licence details before uploading documents');
  const type = String(req.body.type || 'license').slice(0, 40);
  const created = [];
  for (const file of req.files) {
    const { rows } = await query(
      `INSERT INTO driver_documents (driver_id, type, file_path, status)
       VALUES ($1,$2,$3,'pending') RETURNING id, type, status, uploaded_at`,
      [driver.id, type, path.basename(file.path)],
    );
    created.push(rows[0]);
  }
  await query(`UPDATE drivers SET status = 'pending' WHERE id = $1 AND status <> 'verified'`, [driver.id]);
  await audit({ actorId: req.user.id, action: 'driver.documents_uploaded', entity: 'driver', entityId: driver.id, meta: { count: created.length }, ip: req.ip });
  res.status(201).json({ data: { documents: created } });
});

accountRouter.get('/driver/documents/:id/file', authenticate, validate({ params: z.object({ id: z.string().uuid() }) }), async (req, res) => {
  const doc = await one(
    `SELECT d.*, dr.user_id FROM driver_documents d JOIN drivers dr ON dr.id = d.driver_id WHERE d.id = $1`,
    [req.p.id],
  );
  if (!doc) throw ApiError.notFound('Document not found');
  const staff = ['super_admin', 'admin', 'branch_manager', 'rental_manager', 'support'].includes(req.user.role_key);
  if (doc.user_id !== req.user.id && !staff) throw ApiError.forbidden();
  const file = path.join(config.paths.privateUploads, path.basename(doc.file_path));
  if (!fs.existsSync(file)) throw ApiError.notFound('File is no longer available');
  res.setHeader('Cache-Control', 'private, no-store');
  res.sendFile(file);
});

/* ---------------------------------------------------------------- sessions */
accountRouter.get('/sessions', authenticate, async (req, res) => {
  const { rows } = await query(
    `SELECT id, user_agent, ip, created_at, last_used_at, expires_at
       FROM sessions WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > now()
      ORDER BY last_used_at DESC`,
    [req.user.id],
  );
  res.json({ data: rows.map((s) => ({ ...s, current: s.id === req.sessionId })) });
});

accountRouter.delete('/sessions/:id', authenticate, validate({ params: z.object({ id: z.string().uuid() }) }), async (req, res) => {
  await query('UPDATE sessions SET revoked_at = now() WHERE id = $1 AND user_id = $2', [req.p.id, req.user.id]);
  res.json({ data: { ok: true } });
});

/* ----------------------------------------------------------------- uploads */
accountRouter.post('/avatar', authenticate, uploadPublicImage.single('file'), async (req, res) => {
  if (!req.file) throw ApiError.badRequest('Select an image to upload');
  const url = publicUrl(req.file);
  await query('UPDATE users SET avatar_url = $1 WHERE id = $2', [url, req.user.id]);
  res.status(201).json({ data: { url } });
});

export const uploadsRouter = Router();

uploadsRouter.post('/', optionalAuth, requireStaff, uploadPublicImage.array('files', 8), async (req, res) => {
  if (!req.files?.length) throw ApiError.badRequest('Select at least one image');
  res.status(201).json({ data: { files: req.files.map((f) => ({ url: publicUrl(f), name: f.originalname })) } });
});
