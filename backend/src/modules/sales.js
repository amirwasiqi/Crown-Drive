import { Router } from 'express';
import { z } from 'zod';
import { query, one } from '../db/pool.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { reference } from '../utils/crypto.js';
import { ApiError } from '../utils/http.js';
import { resolveProvider, createPayment } from '../services/payments.js';
import { sendEmail } from '../services/email.js';
import { audit, notify } from '../services/audit.js';
import { config } from '../config/env.js';

export const salesRouter = Router();

const round = (n) => Math.round((Number(n) || 0) * 100) / 100;

const listingQuery = z.object({
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().max(60).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  condition: z.enum(['new', 'used', 'certified']).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'year_desc', 'rating']).optional().default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(60).optional().default(12),
});

salesRouter.get('/listings', validate({ query: listingQuery }), async (req, res) => {
  const q = req.q;
  const where = [`sl.status IN ('active','reserved')`, `v.status <> 'archived'`];
  const params = [];
  const p = (v) => { params.push(v); return `$${params.length}`; };
  if (q.search) {
    const t = `%${q.search}%`;
    where.push(`(v.make ILIKE ${p(t)} OR v.model ILIKE ${p(t)} OR (v.make || ' ' || v.model) ILIKE ${p(t)})`);
  }
  if (q.category) where.push(`v.category = ${p(q.category)}`);
  if (q.condition) where.push(`v.condition = ${p(q.condition)}`);
  if (q.minPrice !== undefined) where.push(`sl.price >= ${p(q.minPrice)}`);
  if (q.maxPrice !== undefined) where.push(`sl.price <= ${p(q.maxPrice)}`);

  const orderBy = {
    newest: 'sl.created_at DESC',
    price_asc: 'sl.price ASC',
    price_desc: 'sl.price DESC',
    year_desc: 'v.year DESC',
    rating: 'v.rating DESC',
  }[q.sort];

  const clause = where.join(' AND ');
  const offset = (q.page - 1) * q.limit;
  const [rows, total] = await Promise.all([
    query(
      `SELECT sl.*, v.id AS vehicle_id, v.slug, v.make, v.model, v.year, v.category, v.main_image, v.images,
              v.transmission, v.fuel_type, v.seats, v.mileage, v.engine, v.horsepower, v.rating, v.features,
              b.name AS branch_name
         FROM sales_listings sl JOIN vehicles v ON v.id = sl.vehicle_id
         LEFT JOIN branches b ON b.id = v.branch_id
        WHERE ${clause} ORDER BY ${orderBy} LIMIT ${p(q.limit)} OFFSET ${p(offset)}`,
      params,
    ),
    query(
      `SELECT count(*)::int AS total FROM sales_listings sl JOIN vehicles v ON v.id = sl.vehicle_id WHERE ${clause}`,
      params.slice(0, -2),
    ),
  ]);
  res.json({
    data: rows.rows,
    meta: { total: total.rows[0].total, page: q.page, limit: q.limit, pages: Math.max(1, Math.ceil(total.rows[0].total / q.limit)) },
  });
});

salesRouter.post('/enquiries', optionalAuth, validate({
  body: z.object({
    vehicleId: z.string().uuid().optional(),
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(180),
    phone: z.string().trim().max(40).optional().or(z.literal('')),
    message: z.string().trim().min(10).max(3000),
  }),
}), async (req, res) => {
  const b = req.body;
  let vehicle = null;
  if (b.vehicleId) {
    vehicle = await one('SELECT id, make, model, year, sale_price FROM vehicles WHERE id = $1', [b.vehicleId]);
  }
  const { rows } = await query(
    `INSERT INTO sales_enquiries (user_id,vehicle_id,name,email,phone,message,status)
     VALUES ($1,$2,$3,$4,$5,$6,'new') RETURNING id, created_at`,
    [req.user?.id || null, b.vehicleId || null, b.name, b.email, b.phone || null, b.message],
  );

  const subject = vehicle
    ? `[Crown Drive Sales] ${vehicle.year} ${vehicle.make} ${vehicle.model} enquiry`
    : '[Crown Drive Sales] New vehicle enquiry';
  await sendEmail({
    to: config.email.contactReceiver,
    subject,
    replyTo: b.email,
    html: `<div style="font-family:Arial,sans-serif;background:#0b0b0b;color:#f5f5f5;padding:24px">
      <h2 style="color:#d4af37">New sales enquiry</h2>
      <p><strong>${b.name}</strong> &lt;${b.email}&gt;${b.phone ? ` · ${b.phone}` : ''}</p>
      ${vehicle ? `<p>Vehicle: ${vehicle.year} ${vehicle.make} ${vehicle.model} — $${Number(vehicle.sale_price).toFixed(2)}</p>` : ''}
      <p style="white-space:pre-wrap">${b.message.replace(/[<>]/g, '')}</p>
    </div>`,
  });

  await audit({ actorId: req.user?.id || null, action: 'sales.enquiry', entity: 'sales_enquiry', entityId: rows[0].id, ip: req.ip });
  res.status(201).json({ data: { ok: true, id: rows[0].id, message: 'Thank you — our sales team will contact you shortly.' } });
});

salesRouter.get('/enquiries', authenticate, async (req, res) => {
  const { rows } = await query(
    `SELECT e.*, v.make, v.model, v.year FROM sales_enquiries e
       LEFT JOIN vehicles v ON v.id = e.vehicle_id
      WHERE e.user_id = $1 ORDER BY e.created_at DESC`,
    [req.user.id],
  );
  res.json({ data: rows });
});

salesRouter.post('/orders', authenticate, validate({
  body: z.object({
    vehicleId: z.string().uuid(),
    paymentOption: z.enum(['deposit', 'full']).default('deposit'),
    deliveryType: z.enum(['branch', 'delivery']).default('branch'),
    branchId: z.string().uuid().optional(),
    deliveryAddress: z.object({
      line1: z.string().trim().min(3).max(200),
      city: z.string().trim().min(2).max(120),
      state: z.string().trim().min(2).max(80),
      zip: z.string().trim().min(3).max(20),
    }).optional(),
    provider: z.enum(['auto', 'stripe', 'paypal', 'mock']).optional().default('auto'),
  }),
}), async (req, res) => {
  const b = req.body;
  resolveProvider(b.provider);
  if (b.deliveryType === 'delivery' && !b.deliveryAddress) throw ApiError.badRequest('A delivery address is required');

  const vehicle = await one(
    `SELECT v.*, sl.id AS listing_id, sl.price AS listing_price, sl.status AS listing_status
       FROM vehicles v LEFT JOIN sales_listings sl ON sl.vehicle_id = v.id
      WHERE v.id = $1`,
    [b.vehicleId],
  );
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  if (!vehicle.available_for_sale || !vehicle.listing_id) throw ApiError.badRequest('This vehicle is not for sale');
  if (!['active', 'reserved'].includes(vehicle.listing_status)) throw ApiError.badRequest('This listing is no longer available');

  const amount = round(vehicle.listing_price || vehicle.sale_price);
  const deposit = round(amount * 0.1);
  const payNow = b.paymentOption === 'full' ? amount : deposit;
  const ref = reference('ALX-S');

  const { rows } = await query(
    `INSERT INTO sales_orders
      (reference,user_id,vehicle_id,amount,deposit,balance_due,status,payment_status,delivery_type,branch_id,delivery_address)
     VALUES ($1,$2,$3,$4,$5,$6,'pending','unpaid',$7,$8,$9) RETURNING *`,
    [ref, req.user.id, vehicle.id, amount, deposit, amount - payNow, b.deliveryType,
      b.branchId || vehicle.branch_id || null, b.deliveryAddress ? JSON.stringify(b.deliveryAddress) : null],
  );
  const order = rows[0];

  const payment = await createPayment({
    userId: req.user.id,
    email: req.user.email,
    amount: payNow,
    purpose: 'sales_order',
    relatedType: 'sales_order',
    relatedId: order.id,
    provider: b.provider,
    branchId: b.branchId || vehicle.branch_id,
    reqIp: req.ip,
  });

  if (payment.paid) {
    await query(`UPDATE sales_listings SET status = 'reserved', updated_at = now() WHERE vehicle_id = $1`, [vehicle.id]);
  }
  await notify(req.user.id, 'sales', 'Vehicle order created', `Your order ${order.reference} has been created. Our sales team will contact you.`);
  await audit({ actorId: req.user.id, action: 'sales.order_created', entity: 'sales_order', entityId: order.id, meta: { amount, payNow }, ip: req.ip });

  const fresh = await one('SELECT * FROM sales_orders WHERE id = $1', [order.id]);
  res.status(201).json({
    data: { order: fresh, payment: payment.payment, checkoutUrl: payment.checkoutUrl || payment.approvalUrl || null },
  });
});

salesRouter.get('/orders', authenticate, async (req, res) => {
  const { rows } = await query(
    `SELECT o.*, v.make, v.model, v.year, v.main_image, v.slug AS vehicle_slug
       FROM sales_orders o JOIN vehicles v ON v.id = o.vehicle_id
      WHERE o.user_id = $1 ORDER BY o.created_at DESC`,
    [req.user.id],
  );
  res.json({ data: rows });
});
