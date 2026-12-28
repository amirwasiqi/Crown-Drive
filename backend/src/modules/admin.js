import { Router } from 'express';
import { z } from 'zod';
import { query, one, withTransaction } from '../db/pool.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError } from '../utils/http.js';
import { hashPassword, reference } from '../utils/crypto.js';
import { ROLE_DEFINITIONS } from '../config/constants.js';
import { invalidatePermissionCache } from '../services/permissions.js';
import { getSettings, setSetting } from '../services/settings.js';
import { sendEmail } from '../services/email.js';
import { sendSms } from '../services/sms.js';
import { audit, notify } from '../services/audit.js';
import { config } from '../config/env.js';
import { passwordSchema, emailSchema } from '../validation/auth.js';
import { flushPendingFirstSignIns, firstSigninPath } from '../services/firstSignin.js';

export const adminRouter = Router();
adminRouter.use(authenticate);

const pageQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const round = (n) => Math.round((Number(n) || 0) * 100) / 100;

/* ----------------------------------------------------------------- overview */
adminRouter.get('/overview', requirePermission('reports:read'), async (_req, res) => {
  const [revenue, rentals, orders, fleet, customers, contacts, pending, chart, statuses, recent, topVehicles, lowStock, salesOrders] = await Promise.all([
    query(`SELECT coalesce(sum(amount),0) AS total,
                  coalesce(sum(amount) FILTER (WHERE created_at >= date_trunc('month', now())),0) AS month
             FROM payments WHERE status = 'paid'`),
    query(`SELECT count(*)::int AS total,
                  count(*) FILTER (WHERE status = 'active')::int AS active,
                  count(*) FILTER (WHERE status IN ('confirmed','ready_for_pickup'))::int AS upcoming,
                  coalesce(sum(total) FILTER (WHERE status IN ('confirmed','active','completed')),0) AS value
             FROM reservations`),
    query(`SELECT count(*)::int AS total, coalesce(sum(total) FILTER (WHERE payment_status = 'paid'),0) AS revenue
             FROM product_orders`),
    query(`SELECT count(*)::int AS total,
                  count(*) FILTER (WHERE available_for_rent)::int AS rental,
                  count(*) FILTER (WHERE available_for_sale)::int AS sale,
                  count(*) FILTER (WHERE status = 'maintenance')::int AS maintenance,
                  count(*) FILTER (WHERE status = 'archived')::int AS archived
             FROM vehicles`),
    query(`SELECT count(*)::int AS total, count(*) FILTER (WHERE created_at >= date_trunc('month', now()))::int AS new_month
             FROM users WHERE role_key = 'customer'`),
    query(`SELECT count(*)::int AS total, count(*) FILTER (WHERE status = 'new')::int AS unread FROM contact_messages`),
    query(`SELECT
             (SELECT count(*)::int FROM sales_enquiries WHERE status = 'new') AS enquiries,
             (SELECT count(*)::int FROM driver_documents WHERE status = 'pending') AS documents,
             (SELECT count(*)::int FROM reservations WHERE status = 'awaiting_payment') AS awaiting_payment`),
    query(`SELECT to_char(date_trunc('month', m), 'YYYY-MM') AS month,
                  coalesce((SELECT sum(amount) FROM payments p WHERE p.status = 'paid' AND date_trunc('month', p.created_at) = m), 0) AS revenue,
                  coalesce((SELECT count(*) FROM reservations r WHERE date_trunc('month', r.created_at) = m), 0)::int AS reservations
             FROM generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') AS m
             ORDER BY m`),
    query(`SELECT status, count(*)::int AS count FROM reservations GROUP BY status`),
    query(`SELECT a.id, a.action, a.entity, a.entity_id, a.created_at, u.full_name AS actor_name
             FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.created_at DESC LIMIT 8`),
    query(`SELECT v.id, v.make, v.model, v.year, v.main_image, v.rental_count, v.rating FROM vehicles v
             ORDER BY v.rental_count DESC, v.rating DESC LIMIT 5`),
    query(`SELECT id, name, sku, stock FROM products WHERE stock <= 10 AND status = 'active' ORDER BY stock ASC LIMIT 6`),
    query(`SELECT coalesce(sum(amount),0) AS total FROM sales_orders WHERE payment_status IN ('deposit','paid')`),
  ]);

  res.json({
    data: {
      kpis: {
        revenue_total: round(revenue.rows[0].total),
        revenue_month: round(revenue.rows[0].month),
        reservations_total: rentals.rows[0].total,
        reservations_active: rentals.rows[0].active,
        reservations_upcoming: rentals.rows[0].upcoming,
        reservation_value: round(rentals.rows[0].value),
        orders_total: orders.rows[0].total,
        order_revenue: round(orders.rows[0].revenue),
        sales_revenue: round(salesOrders.rows[0].total),
        fleet_total: fleet.rows[0].total,
        fleet_rental: fleet.rows[0].rental,
        fleet_sale: fleet.rows[0].sale,
        fleet_maintenance: fleet.rows[0].maintenance,
        customers_total: customers.rows[0].total,
        customers_new_month: customers.rows[0].new_month,
        contact_total: contacts.rows[0].total,
        contact_unread: contacts.rows[0].unread,
        pending_enquiries: pending.rows[0].enquiries,
        pending_documents: pending.rows[0].documents,
        awaiting_payment: pending.rows[0].awaiting_payment,
      },
      chart: chart.rows,
      statuses: statuses.rows,
      recent_activity: recent.rows,
      top_vehicles: topVehicles.rows,
      low_stock: lowStock.rows,
    },
  });
});

/* ------------------------------------------------------------------- health */
adminRouter.get('/system/health', requirePermission('system:read'), async (_req, res) => {
  const started = Date.now();
  const db = await one('SELECT now() AS now, version() AS version');
  const latency = Date.now() - started;
  const [counts, sessions] = await Promise.all([
    query(`SELECT
      (SELECT count(*)::int FROM users) AS users,
      (SELECT count(*)::int FROM vehicles) AS vehicles,
      (SELECT count(*)::int FROM reservations) AS reservations,
      (SELECT count(*)::int FROM product_orders) AS orders,
      (SELECT count(*)::int FROM payments) AS payments,
      (SELECT count(*)::int FROM audit_logs) AS audit_logs,
      (SELECT count(*)::int FROM customer_events WHERE event = 'first_signin') AS first_signins,
      (SELECT count(*)::int FROM customer_events WHERE event = 'first_signin' AND file_synced = false) AS first_signins_pending`),
    query(`SELECT count(*)::int AS active FROM sessions WHERE revoked_at IS NULL AND expires_at > now()`),
  ]);
  const mem = process.memoryUsage();
  res.json({
    data: {
      status: 'ok',
      uptime_seconds: Math.round(process.uptime()),
      node_version: process.version,
      memory: { rss_mb: round(mem.rss / 1048576), heap_used_mb: round(mem.heapUsed / 1048576) },
      database: {
        version: String(db.version).split(',')[0],
        server_time: db.now,
        latency_ms: latency,
        pool_total: 10,
      },
      counts: { ...counts.rows[0], active_sessions: sessions.rows[0].active },
      integrations: {
        google_oauth: config.google.enabled ? 'configured' : 'not configured',
        email: config.email.mode === 'live' && config.email.resendKey ? 'live' : 'mock',
        sms: config.sms.mode === 'live' && config.sms.sid ? 'live' : 'mock',
        payments: config.payments.mode === 'live' ? 'live' : 'mock',
        stripe_key: Boolean(config.payments.stripeKey),
        paypal: Boolean(config.payments.paypalId && config.payments.paypalSecret),
        storage: config.storage.driver,
      },
      first_signins_file: { path: firstSigninPath(), exists: true },
      demo_mode: config.demoMode,
    },
  });
});

adminRouter.post('/system/flush-first-signins', requirePermission('system:read'), async (req, res) => {
  const written = await flushPendingFirstSignIns();
  await audit({ actorId: req.user.id, action: 'system.flush_first_signins', meta: { written }, ip: req.ip });
  res.json({ data: { ok: true, written } });
});

/* --------------------------------------------------------------------- users */
adminRouter.get('/users', requirePermission('users:read'), validate({ query: pageQuery.extend({
  search: z.string().trim().max(120).optional(),
  role: z.string().trim().max(40).optional(),
  status: z.string().trim().max(20).optional(),
}) }), async (req, res) => {
  const { page, limit } = req.q;
  const where = [];
  if (!config.demoMode) where.push("u.email NOT ILIKE '%@autolux.demo'");
  const params = [];
  const p = (v) => { params.push(v); return `$${params.length}`; };
  if (req.q.search) {
    const t = `%${req.q.search}%`;
    where.push(`(u.full_name ILIKE ${p(t)} OR u.email ILIKE ${p(t)} OR coalesce(u.phone,'') ILIKE ${p(t)})`);
  }
  if (req.q.role) where.push(`u.role_key = ${p(req.q.role)}`);
  if (req.q.status) where.push(`u.status = ${p(req.q.status)}`);
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows, total] = await Promise.all([
    query(
      `SELECT u.id, u.email, u.full_name, u.phone, u.avatar_url, u.role_key, u.status,
              u.email_verified_at, u.mfa_enabled, u.first_signin_at, u.last_login_at, u.created_at,
              b.name AS branch_name
         FROM users u LEFT JOIN branches b ON b.id = u.branch_id
         ${clause} ORDER BY u.created_at DESC LIMIT ${p(limit)} OFFSET ${p((page - 1) * limit)}`,
      params,
    ),
    query(`SELECT count(*)::int AS total FROM users u ${clause}`, params.slice(0, -2)),
  ]);
  res.json({ data: rows.rows, meta: { total: total.rows[0].total, page, limit, pages: Math.max(1, Math.ceil(total.rows[0].total / limit)) } });
});

adminRouter.get('/users/:id', requirePermission('users:read'), validate({ params: z.object({ id: z.string().uuid() }) }), async (req, res) => {
  const user = await one(
    `SELECT u.*, b.name AS branch_name FROM users u LEFT JOIN branches b ON b.id = u.branch_id WHERE u.id = $1`,
    [req.p.id],
  );
  if (!user) throw ApiError.notFound('User not found');
  const { password_hash, ...safe } = user;
  const [reservations, orders, payments, sessions] = await Promise.all([
    query(`SELECT reference, status, total, pickup_at, return_at FROM reservations WHERE user_id = $1 ORDER BY created_at DESC LIMIT 10`, [user.id]),
    query(`SELECT reference, status, total FROM product_orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 10`, [user.id]),
    query(`SELECT reference, amount, status, purpose, created_at FROM payments WHERE user_id = $1 ORDER BY created_at DESC LIMIT 10`, [user.id]),
    query(`SELECT id, user_agent, ip, last_used_at, created_at FROM sessions WHERE user_id = $1 AND revoked_at IS NULL ORDER BY last_used_at DESC LIMIT 10`, [user.id]),
  ]);
  res.json({ data: { user: safe, reservations: reservations.rows, orders: orders.rows, payments: payments.rows, sessions: sessions.rows } });
});

adminRouter.post('/users', requirePermission('users:write'), validate({
  body: z.object({
    fullName: z.string().trim().min(2).max(120),
    email: emailSchema,
    password: passwordSchema.optional(),
    role: z.string().trim().min(2).max(40),
    branchId: z.string().uuid().nullable().optional(),
    phone: z.string().trim().max(40).optional().or(z.literal('')),
    status: z.enum(['active', 'suspended', 'pending']).optional(),
  }),
}), async (req, res) => {
  const b = req.body;
  const role = await one('SELECT key FROM roles WHERE key = $1', [b.role]);
  if (!role) throw ApiError.badRequest('Unknown role');
  if (b.role === 'super_admin' && req.user.role_key !== 'super_admin') throw ApiError.forbidden('Only a Super Admin can create another Super Admin');
  const existing = await one('SELECT id FROM users WHERE lower(email) = lower($1)', [b.email]);
  if (existing) throw ApiError.conflict('A user with that email already exists');
  const tempPassword = b.password || `CrownDrive-${Math.random().toString(36).slice(2, 10)}A1`;
  const hash = await hashPassword(tempPassword);
  const { rows } = await query(
    `INSERT INTO users (email, password_hash, full_name, phone, role_key, branch_id, status, email_verified_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,now()) RETURNING id, email, full_name, role_key, status, created_at`,
    [b.email, hash, b.fullName, b.phone || null, b.role, b.branchId || null, b.status || 'active'],
  );
  const delivery = await sendEmail({
    to: b.email,
    subject: 'Your Crown Drive staff account',
    html: `<div style="font-family:Arial;padding:24px"><h2 style="color:#C8A24A">Welcome to Crown Drive</h2>
      <p>An account has been created for you.</p><p>Email: <strong>${b.email}</strong></p>
      <p>Temporary password: <strong>${tempPassword}</strong></p>
      <p>Please sign in and change your password immediately.</p></div>`,
  });
  await audit({ actorId: req.user.id, action: 'user.created', entity: 'user', entityId: rows[0].id, meta: { role: b.role }, ip: req.ip });
  res.status(201).json({ data: { user: rows[0], temporaryPassword: tempPassword, emailStatus: delivery.status } });
});

adminRouter.patch('/users/:id', requirePermission('users:write'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    fullName: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().max(40).nullable().optional(),
    role: z.string().trim().max(40).optional(),
    branchId: z.string().uuid().nullable().optional(),
    status: z.enum(['active', 'suspended', 'pending']).optional(),
    emailVerified: z.boolean().optional(),
    language: z.enum(['en', 'de', 'fr', 'ar']).optional(),
  }),
}), async (req, res) => {
  const b = req.body;
  if (b.role === 'super_admin' && req.user.role_key !== 'super_admin') throw ApiError.forbidden('Only a Super Admin can grant that role');
  if (req.p.id === req.user.id && b.status && b.status !== 'active') throw ApiError.badRequest('You cannot suspend your own account');
  if (b.role) {
    const role = await one('SELECT key FROM roles WHERE key = $1', [b.role]);
    if (!role) throw ApiError.badRequest('Unknown role');
  }
  const { rows } = await query(
    `UPDATE users SET
       full_name = COALESCE($1, full_name),
       phone = CASE WHEN $2::boolean THEN $3 ELSE phone END,
       role_key = COALESCE($4, role_key),
       branch_id = CASE WHEN $5::boolean THEN $6 ELSE branch_id END,
       status = COALESCE($7, status),
       email_verified_at = CASE WHEN $8::boolean THEN COALESCE(email_verified_at, now()) ELSE email_verified_at END,
       language = COALESCE($9, language)
     WHERE id = $10
     RETURNING id, email, full_name, phone, role_key, branch_id, status, email_verified_at, created_at`,
    [b.fullName, 'phone' in b, b.phone, b.role, 'branchId' in b, b.branchId, b.status, b.emailVerified === true, b.language, req.p.id],
  );
  if (!rows.length) throw ApiError.notFound('User not found');
  invalidatePermissionCache();
  await audit({ actorId: req.user.id, action: 'user.updated', entity: 'user', entityId: req.p.id, meta: b, ip: req.ip });
  res.json({ data: { user: rows[0] } });
});

adminRouter.post('/users/:id/reset-password', requirePermission('users:write'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({ password: passwordSchema }),
}), async (req, res) => {
  const hash = await hashPassword(req.body.password);
  const { rows } = await query('UPDATE users SET password_hash = $1 WHERE id = $2 RETURNING id, email', [hash, req.p.id]);
  if (!rows.length) throw ApiError.notFound('User not found');
  await query('UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [req.p.id]);
  await audit({ actorId: req.user.id, action: 'user.password_reset_by_admin', entity: 'user', entityId: req.p.id, ip: req.ip });
  res.json({ data: { ok: true } });
});

adminRouter.delete('/users/:id', requirePermission('users:write'), validate({ params: z.object({ id: z.string().uuid() }) }), async (req, res) => {
  if (req.p.id === req.user.id) throw ApiError.badRequest('You cannot delete your own account');
  const target = await one('SELECT role_key FROM users WHERE id = $1', [req.p.id]);
  if (!target) throw ApiError.notFound('User not found');
  if (target.role_key === 'super_admin' && req.user.role_key !== 'super_admin') throw ApiError.forbidden();
  await query(`UPDATE users SET status = 'deleted' WHERE id = $1`, [req.p.id]);
  await query('UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [req.p.id]);
  await audit({ actorId: req.user.id, action: 'user.deleted', entity: 'user', entityId: req.p.id, ip: req.ip });
  res.json({ data: { ok: true } });
});

/* --------------------------------------------------------------- roles perms */
adminRouter.get('/roles', requirePermission('roles:manage'), async (_req, res) => {
  const [roles, permissions, grants] = await Promise.all([
    query('SELECT * FROM roles ORDER BY level DESC'),
    query('SELECT * FROM permissions ORDER BY grp, label'),
    query('SELECT * FROM role_permissions'),
  ]);
  const matrix = {};
  for (const g of grants.rows) {
    matrix[g.role_key] = matrix[g.role_key] || [];
    matrix[g.role_key].push(g.permission_key);
  }
  res.json({ data: { roles: roles.rows, permissions: permissions.rows, matrix } });
});

adminRouter.put('/roles/:role/permissions', requirePermission('roles:manage'), validate({
  params: z.object({ role: z.string().trim().min(2).max(40) }),
  body: z.object({ permissions: z.array(z.string().max(80)).max(200) }),
}), async (req, res) => {
  const role = await one('SELECT key FROM roles WHERE key = $1', [req.p.role]);
  if (!role) throw ApiError.notFound('Role not found');
  if (req.p.role === 'super_admin') throw ApiError.badRequest('Super Admin always has all permissions');
  const valid = await query('SELECT key FROM permissions');
  const validKeys = new Set(valid.rows.map((r) => r.key));
  const keys = req.body.permissions.filter((p) => validKeys.has(p));
  await withTransaction(async (client) => {
    await client.query('DELETE FROM role_permissions WHERE role_key = $1', [req.p.role]);
    for (const key of keys) {
      await client.query('INSERT INTO role_permissions (role_key, permission_key) VALUES ($1,$2)', [req.p.role, key]);
    }
  });
  invalidatePermissionCache();
  await audit({ actorId: req.user.id, action: 'role.permissions_updated', entity: 'role', entityId: req.p.role, meta: { count: keys.length }, ip: req.ip });
  res.json({ data: { ok: true, permissions: keys } });
});

/* ----------------------------------------------------------------- branches */
adminRouter.get('/branches', requirePermission('branches:read'), async (_req, res) => {
  const { rows } = await query(
    `SELECT b.*,
       (SELECT count(*)::int FROM vehicles v WHERE v.branch_id = b.id) AS vehicle_count,
       (SELECT count(*)::int FROM reservations r WHERE r.pickup_branch_id = b.id) AS reservation_count,
       (SELECT count(*)::int FROM users u WHERE u.branch_id = b.id) AS staff_count
     FROM branches b ORDER BY b.state, b.city`,
  );
  res.json({ data: rows });
});

const branchSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).max(80).optional(),
  name: z.string().trim().min(3).max(120),
  address: z.string().trim().min(3).max(200),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(40),
  zip: z.string().trim().min(3).max(20),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  email: z.string().trim().max(180).optional().or(z.literal('')),
  status: z.enum(['active', 'inactive', 'coming_soon']).optional(),
  lat: z.coerce.number().min(-90).max(90).nullable().optional(),
  lng: z.coerce.number().min(-180).max(180).nullable().optional(),
  managerName: z.string().trim().max(120).optional().or(z.literal('')),
  hours: z.array(z.any()).optional(),
  rentalPolicies: z.record(z.any()).optional(),
  deliveryOptions: z.record(z.any()).optional(),
});

adminRouter.post('/branches', requirePermission('branches:write'), validate({ body: branchSchema }), async (req, res) => {
  const b = req.body;
  const slug = b.slug || b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const { rows } = await query(
    `INSERT INTO branches (slug,name,address,city,state,zip,phone,email,status,lat,lng,manager_name,hours,rental_policies,delivery_options)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *`,
    [slug, b.name, b.address, b.city, b.state, b.zip, b.phone || null, b.email || null, b.status || 'active',
      b.lat ?? null, b.lng ?? null, b.managerName || null, JSON.stringify(b.hours || []),
      JSON.stringify(b.rentalPolicies || {}), JSON.stringify(b.deliveryOptions || {})],
  );
  await audit({ actorId: req.user.id, action: 'branch.created', entity: 'branch', entityId: rows[0].id, ip: req.ip });
  res.status(201).json({ data: { branch: rows[0] } });
});

adminRouter.patch('/branches/:id', requirePermission('branches:write'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: branchSchema.partial(),
}), async (req, res) => {
  const b = req.body;
  const existing = await one('SELECT * FROM branches WHERE id = $1', [req.p.id]);
  if (!existing) throw ApiError.notFound('Branch not found');
  const { rows } = await query(
    `UPDATE branches SET name=$1, address=$2, city=$3, state=$4, zip=$5, phone=$6, email=$7,
       status=$8, lat=$9, lng=$10, manager_name=$11, hours=$12, rental_policies=$13, delivery_options=$14
     WHERE id=$15 RETURNING *`,
    [b.name ?? existing.name, b.address ?? existing.address, b.city ?? existing.city, b.state ?? existing.state,
      b.zip ?? existing.zip, b.phone ?? existing.phone, b.email ?? existing.email, b.status ?? existing.status,
      b.lat ?? existing.lat, b.lng ?? existing.lng, b.managerName ?? existing.manager_name,
      JSON.stringify(b.hours ?? existing.hours), JSON.stringify(b.rentalPolicies ?? existing.rental_policies),
      JSON.stringify(b.deliveryOptions ?? existing.delivery_options), req.p.id],
  );
  await audit({ actorId: req.user.id, action: 'branch.updated', entity: 'branch', entityId: req.p.id, ip: req.ip });
  res.json({ data: { branch: rows[0] } });
});

/* ------------------------------------------------------------------ settings */
adminRouter.get('/settings', requirePermission('settings:manage'), async (_req, res) => {
  res.json({ data: await getSettings() });
});

adminRouter.put('/settings', requirePermission('settings:manage'), validate({
  body: z.record(z.any()),
}), async (req, res) => {
  const allowed = ['brand', 'social', 'taxes', 'rental', 'shop', 'termsVersion', 'maintenance', 'content', 'security', 'notifications'];
  const updated = [];
  for (const [key, value] of Object.entries(req.body)) {
    if (!allowed.includes(key)) continue;
    await setSetting(key, value);
    updated.push(key);
  }
  await audit({ actorId: req.user.id, action: 'settings.updated', meta: { keys: updated }, ip: req.ip });
  res.json({ data: { ok: true, updated } });
});

/* --------------------------------------------------------------------- audit */
adminRouter.get('/audit', requirePermission('audit:read'), validate({ query: pageQuery.extend({
  action: z.string().trim().max(100).optional(),
  actor: z.string().uuid().optional(),
}) }), async (req, res) => {
  const { page, limit } = req.q;
  const where = [];
  const params = [];
  const p = (v) => { params.push(v); return `$${params.length}`; };
  if (req.q.action) where.push(`a.action ILIKE ${p(`%${req.q.action}%`)}`);
  if (req.q.actor) where.push(`a.actor_id = ${p(req.q.actor)}`);
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows, total] = await Promise.all([
    query(
      `SELECT a.*, u.full_name AS actor_name, u.email AS actor_email FROM audit_logs a
         LEFT JOIN users u ON u.id = a.actor_id ${clause}
        ORDER BY a.created_at DESC LIMIT ${p(limit)} OFFSET ${p((page - 1) * limit)}`,
      params,
    ),
    query(`SELECT count(*)::int AS total FROM audit_logs a ${clause}`, params.slice(0, -2)),
  ]);
  res.json({ data: rows.rows, meta: { total: total.rows[0].total, page, limit, pages: Math.max(1, Math.ceil(total.rows[0].total / limit)) } });
});

/* ------------------------------------------------------------------ reports */
adminRouter.get('/reports/revenue', requirePermission('finance:read'), validate({ query: z.object({
  months: z.coerce.number().int().min(3).max(36).default(12),
}) }), async (req, res) => {
  const months = req.q.months;
  const [series, byPurpose, byBranch, yearTotals] = await Promise.all([
    query(
      `SELECT to_char(date_trunc('month', m), 'YYYY-MM') AS month,
              coalesce((SELECT sum(amount) FROM payments p WHERE p.status='paid' AND date_trunc('month',p.created_at)=m),0) AS income,
              coalesce((SELECT sum(amount) FROM financial_transactions f WHERE f.type='expense' AND date_trunc('month',f.created_at)=m),0) AS expense,
              coalesce((SELECT sum(amount) FROM refunds r WHERE r.status='succeeded' AND date_trunc('month',r.created_at)=m),0) AS refunds
         FROM generate_series(date_trunc('month', now()) - ($1 || ' months')::interval, date_trunc('month', now()), interval '1 month') AS m
         ORDER BY m`,
      [String(months - 1)],
    ),
    query(`SELECT purpose, coalesce(sum(amount),0) AS amount, count(*)::int AS count FROM payments WHERE status='paid' GROUP BY purpose ORDER BY amount DESC`),
    query(`SELECT coalesce(b.name,'Unassigned') AS branch, coalesce(sum(r.total),0) AS revenue, count(*)::int AS reservations
             FROM reservations r LEFT JOIN branches b ON b.id = r.pickup_branch_id
            WHERE r.status IN ('confirmed','active','completed') GROUP BY b.name ORDER BY revenue DESC`),
    query(`SELECT coalesce(sum(amount),0) AS gross, count(*)::int AS payments FROM payments WHERE status='paid'`),
  ]);
  res.json({
    data: {
      series: series.rows,
      by_purpose: byPurpose.rows,
      by_branch: byBranch.rows,
      totals: { gross: round(yearTotals.rows[0].gross), payments: yearTotals.rows[0].payments },
    },
  });
});

/* ------------------------------------------------------------------ exports */
const EXPORTS = {
  users: {
    perm: 'exports:manage',
    sql: `SELECT id, email, full_name, phone, role_key, status, language, first_signin_at, last_login_at, created_at FROM users ORDER BY created_at DESC`,
  },
  vehicles: {
    perm: 'exports:manage',
    sql: `SELECT id, make, model, year, category, transmission, fuel_type, seats, engine, horsepower, mileage,
                 condition, rental_price_daily, sale_price, status, available_for_rent, available_for_sale, created_at
            FROM vehicles ORDER BY created_at DESC`,
  },
  reservations: {
    perm: 'exports:manage',
    sql: `SELECT reference, status, pickup_at, return_at, days, subtotal, tax, total, amount_paid, balance_due, created_at FROM reservations ORDER BY created_at DESC`,
  },
  orders: {
    perm: 'exports:manage',
    sql: `SELECT reference, status, payment_status, subtotal, discount, shipping_fee, tax, total, created_at FROM product_orders ORDER BY created_at DESC`,
  },
  payments: {
    perm: 'exports:manage',
    sql: `SELECT reference, provider, amount, currency, status, purpose, related_type, created_at FROM payments ORDER BY created_at DESC`,
  },
  contacts: {
    perm: 'exports:manage',
    sql: `SELECT id, name, email, phone, subject, status, email_status, created_at FROM contact_messages ORDER BY created_at DESC`,
  },
  'sales-enquiries': {
    perm: 'exports:manage',
    sql: `SELECT id, name, email, phone, message, status, created_at FROM sales_enquiries ORDER BY created_at DESC`,
  },
  products: {
    perm: 'exports:manage',
    sql: `SELECT id, name, sku, price, compare_at_price, stock, status, created_at FROM products ORDER BY created_at DESC`,
  },
};

function toCsv(rows) {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const escape = (v) => {
    if (v === null || v === undefined) return '';
    const s = v instanceof Date ? v.toISOString() : typeof v === 'object' ? JSON.stringify(v) : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))].join('\n');
}

adminRouter.get('/exports/:resource.csv', requirePermission('exports:manage'), validate({
  params: z.object({ resource: z.string().max(60) }),
}), async (req, res) => {
  const resource = EXPORTS[req.params.resource];
  if (!resource) throw ApiError.notFound('Unknown export');
  const { rows } = await query(resource.sql);
  await audit({ actorId: req.user.id, action: 'export.csv', entity: 'export', entityId: req.params.resource, meta: { rows: rows.length }, ip: req.ip });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="crown-drive-${req.params.resource}-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(toCsv(rows));
});

/* ------------------------------------------------------------ notifications */
adminRouter.post('/broadcast', requirePermission('notifications:manage'), validate({
  body: z.object({
    audience: z.enum(['customers', 'staff', 'all']).default('customers'),
    channels: z.array(z.enum(['inapp', 'email', 'sms'])).min(1).default(['inapp']),
    title: z.string().trim().min(2).max(140),
    message: z.string().trim().min(2).max(3000),
    emailSubject: z.string().trim().max(180).optional(),
  }),
}), async (req, res) => {
  const b = req.body;
  let where = `status = 'active'`;
    if (!config.demoMode) where += " AND email NOT ILIKE '%@autolux.demo'";
  if (b.audience === 'customers') where += ` AND role_key = 'customer'`;
  if (b.audience === 'staff') where += ` AND role_key NOT IN ('customer','deleted')`;
  const { rows: users } = await query(
    `SELECT id, email, full_name, phone, notif_email, notif_sms FROM users WHERE ${where} LIMIT 2000`,
  );
  if (!users.length) throw ApiError.badRequest('No recipients matched that audience');

  let inapp = 0; let emails = 0; let sms = 0; const failures = [];
  for (const user of users) {
    if (b.channels.includes('inapp')) {
      await notify(user.id, 'announcement', b.title, b.message);
      inapp += 1;
    }
    if (b.channels.includes('email') && user.notif_email) {
      const r = await sendEmail({
        to: user.email,
        subject: b.emailSubject || b.title,
        html: `<div style="font-family:Arial;padding:24px;background:#0b0b0b;color:#f5f5f5">
          <h2 style="color:#C8A24A">${b.title}</h2><p style="white-space:pre-wrap">${b.message.replace(/[<>]/g, '')}</p>
          <p style="color:#888;font-size:12px">Crown Drive — Drive the Extraordinary</p></div>`,
      });
      if (r.status === 'failed') failures.push({ user: user.email, channel: 'email', error: r.error });
      else emails += 1;
    }
    if (b.channels.includes('sms') && user.notif_sms && user.phone) {
      const r = await sendSms({ to: user.phone, body: `${b.title}: ${b.message}`.slice(0, 320) });
      if (r.status === 'failed') failures.push({ user: user.email, channel: 'sms', error: r.error });
      else sms += 1;
    }
  }
  await audit({ actorId: req.user.id, action: 'notification.broadcast', meta: { audience: b.audience, recipients: users.length, channels: b.channels }, ip: req.ip });
  res.status(201).json({
    data: { recipients: users.length, inapp, emails, sms, failures: failures.slice(0, 10), mode: { email: config.email.mode, sms: config.sms.mode } },
  });
});

/* --------------------------------------------------------------- sales team */
adminRouter.get('/team', requirePermission('users:read'), async (_req, res) => {
  const { rows } = await query(
    `SELECT id, full_name, email, role_key FROM users WHERE role_key NOT IN ('customer','deleted')
      AND status = 'active' AND ($1 OR email NOT ILIKE '%@autolux.demo') ORDER BY full_name`,
    [config.demoMode],
  );
  res.json({ data: rows });
});

export { reference };
