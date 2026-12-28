import { Router } from 'express';
import { z } from 'zod';
import { query, one, withTransaction } from '../db/pool.js';
import { requirePermission } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError } from '../utils/http.js';
import { audit, notify } from '../services/audit.js';
import { sendEmail } from '../services/email.js';
import { config } from '../config/env.js';
import { generateContractPdf } from '../services/pdf.js';

export const adminCatalogRouter = Router();

const pageQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const round = (n) => Math.round((Number(n) || 0) * 100) / 100;
const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function pager(q) {
  return { page: q.page, limit: q.limit, offset: (q.page - 1) * q.limit };
}

function meta(total, q) {
  return { total: Number(total) || 0, page: q.page, limit: q.limit, pages: Math.max(1, Math.ceil((Number(total) || 0) / q.limit)) };
}

/* ------------------------------------------------------------------ vehicles */
const vehicleSchema = z.object({
  make: z.string().trim().min(1).max(60),
  model: z.string().trim().min(1).max(80),
  year: z.coerce.number().int().min(1900).max(2100),
  category: z.string().trim().min(2).max(60),
  description: z.string().trim().max(4000).optional().or(z.literal('')),
  transmission: z.string().trim().max(40).default('Automatic'),
  fuelType: z.string().trim().max(40).default('Gasoline'),
  seats: z.coerce.number().int().min(1).max(20).default(5),
  doors: z.coerce.number().int().min(1).max(10).default(4),
  engine: z.string().trim().max(120).optional().or(z.literal('')),
  horsepower: z.coerce.number().int().min(0).max(2000).optional(),
  mileage: z.coerce.number().int().min(0).default(0),
  condition: z.enum(['new', 'used', 'certified']).default('new'),
  features: z.array(z.string().max(80)).max(40).default([]),
  images: z.array(z.string().max(600)).max(20).default([]),
  mainImage: z.string().max(600).optional().or(z.literal('')),
  rentalPriceDaily: z.coerce.number().min(0).nullable().optional(),
  rentalPriceWeekly: z.coerce.number().min(0).nullable().optional(),
  rentalPriceMonthly: z.coerce.number().min(0).nullable().optional(),
  marketPrice: z.coerce.number().min(0).nullable().optional(),
  salePrice: z.coerce.number().min(0).nullable().optional(),
  branchId: z.string().uuid().nullable().optional(),
  status: z.enum(['available', 'reserved', 'rented', 'maintenance', 'unavailable', 'for_sale', 'sold', 'archived']).default('available'),
  availableForRent: z.boolean().default(true),
  availableForSale: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  vin: z.string().trim().max(60).optional().or(z.literal('')),
  plate: z.string().trim().max(30).optional().or(z.literal('')),
});

adminCatalogRouter.get('/vehicles', requirePermission('vehicles:read'), validate({ query: pageQuery.extend({
  search: z.string().trim().max(120).optional(),
  status: z.string().trim().max(30).optional(),
  branch: z.string().uuid().optional(),
  category: z.string().trim().max(60).optional(),
  mode: z.enum(['all', 'rent', 'sale']).default('all'),
}) }), async (req, res) => {
  const q = req.q;
  const { limit, offset } = pager(q);
  const where = [];
  const params = [];
  const p = (v) => { params.push(v); return `$${params.length}`; };
  if (q.search) {
    const t = `%${q.search}%`;
    where.push(`(v.make ILIKE ${p(t)} OR v.model ILIKE ${p(t)} OR v.plate ILIKE ${p(t)} OR v.vin ILIKE ${p(t)})`);
  }
  if (q.status) where.push(`v.status = ${p(q.status)}`);
  if (q.branch) where.push(`v.branch_id = ${p(q.branch)}`);
  if (q.category) where.push(`v.category = ${p(q.category)}`);
  if (q.mode === 'rent') where.push('v.available_for_rent = true');
  if (q.mode === 'sale') where.push('v.available_for_sale = true');
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows, total] = await Promise.all([
    query(
      `SELECT v.*, b.name AS branch_name FROM vehicles v LEFT JOIN branches b ON b.id = v.branch_id
       ${clause} ORDER BY v.created_at DESC LIMIT ${p(limit)} OFFSET ${p(offset)}`,
      params,
    ),
    query(`SELECT count(*)::int AS total FROM vehicles v ${clause}`, params.slice(0, -2)),
  ]);
  res.json({ data: rows.rows, meta: meta(total.rows[0].total, q) });
});

adminCatalogRouter.get('/vehicles/:id', requirePermission('vehicles:read'), validate({ params: z.object({ id: z.string().uuid() }) }), async (req, res) => {
  const vehicle = await one(
    `SELECT v.*, b.name AS branch_name FROM vehicles v LEFT JOIN branches b ON b.id = v.branch_id WHERE v.id = $1`,
    [req.p.id],
  );
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  const [history, reservations, listings] = await Promise.all([
    query('SELECT * FROM vehicle_history WHERE vehicle_id = $1 ORDER BY created_at DESC LIMIT 50', [vehicle.id]),
    query(
      `SELECT r.id, r.reference, r.status, r.pickup_at, r.return_at, r.total, u.full_name
         FROM reservations r JOIN users u ON u.id = r.user_id WHERE r.vehicle_id = $1 ORDER BY r.created_at DESC LIMIT 20`,
      [vehicle.id],
    ),
    query('SELECT * FROM sales_listings WHERE vehicle_id = $1', [vehicle.id]),
  ]);
  res.json({ data: { vehicle, history: history.rows, reservations: reservations.rows, listing: listings.rows[0] || null } });
});

adminCatalogRouter.post('/vehicles', requirePermission('vehicles:write'), validate({ body: vehicleSchema }), async (req, res) => {
  const b = req.body;
  const slugBase = `${slugify(b.make)}-${slugify(b.model)}-${b.year}`;
  const existing = await one('SELECT 1 FROM vehicles WHERE slug = $1', [slugBase]);
  const slug = existing ? `${slugBase}-${Date.now().toString(36)}` : slugBase;
  const images = b.images?.length ? b.images : [];
  const { rows } = await query(
    `INSERT INTO vehicles (slug,make,model,year,category,description,transmission,fuel_type,seats,doors,engine,
       horsepower,mileage,condition,features,images,main_image,rental_price_daily,rental_price_weekly,
       rental_price_monthly,market_price,sale_price,branch_id,status,available_for_rent,available_for_sale,
       is_featured,vin,plate)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29)
     RETURNING *`,
    [slug, b.make, b.model, b.year, b.category, b.description || null, b.transmission, b.fuelType, b.seats,
      b.doors, b.engine || null, b.horsepower ?? null, b.mileage, b.condition, JSON.stringify(b.features),
      JSON.stringify(images), b.mainImage || images[0] || null, b.rentalPriceDaily ?? null,
      b.rentalPriceWeekly ?? null, b.rentalPriceMonthly ?? null, b.marketPrice ?? null, b.salePrice ?? null,
      b.branchId || null, b.status, b.availableForRent, b.availableForSale, b.isFeatured, b.vin || null, b.plate || null],
  );
  await query(
    `INSERT INTO vehicle_history (vehicle_id,event,mileage,notes,actor_id) VALUES ($1,'added',$2,'Created in admin dashboard',$3)`,
    [rows[0].id, b.mileage, req.user.id],
  );
  if (b.availableForSale && b.salePrice) {
    await query(
      `INSERT INTO sales_listings (vehicle_id,price,market_price,condition,status) VALUES ($1,$2,$3,$4,'active')
       ON CONFLICT (vehicle_id) DO UPDATE SET price = EXCLUDED.price, status = 'active'`,
      [rows[0].id, b.salePrice, b.marketPrice ?? null, b.condition],
    );
  }
  await audit({ actorId: req.user.id, action: 'vehicle.created', entity: 'vehicle', entityId: rows[0].id, ip: req.ip });
  res.status(201).json({ data: { vehicle: rows[0] } });
});

adminCatalogRouter.patch('/vehicles/:id', requirePermission('vehicles:write'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: vehicleSchema.partial(),
}), async (req, res) => {
  const b = req.body;
  const v = await one('SELECT * FROM vehicles WHERE id = $1', [req.p.id]);
  if (!v) throw ApiError.notFound('Vehicle not found');
  const images = b.images ?? v.images;
  const { rows } = await query(
    `UPDATE vehicles SET make=$1, model=$2, year=$3, category=$4, description=$5, transmission=$6,
       fuel_type=$7, seats=$8, doors=$9, engine=$10, horsepower=$11, mileage=$12, condition=$13,
       features=$14, images=$15, main_image=$16, rental_price_daily=$17, rental_price_weekly=$18,
       rental_price_monthly=$19, market_price=$20, sale_price=$21, branch_id=$22, status=$23,
       available_for_rent=$24, available_for_sale=$25, is_featured=$26, vin=$27, plate=$28
     WHERE id=$29 RETURNING *`,
    [b.make ?? v.make, b.model ?? v.model, b.year ?? v.year, b.category ?? v.category,
      b.description ?? v.description, b.transmission ?? v.transmission, b.fuelType ?? v.fuel_type,
      b.seats ?? v.seats, b.doors ?? v.doors, b.engine ?? v.engine, b.horsepower ?? v.horsepower,
      b.mileage ?? v.mileage, b.condition ?? v.condition,
      JSON.stringify(b.features ?? v.features), JSON.stringify(images), b.mainImage ?? v.main_image,
      b.rentalPriceDaily === undefined ? v.rental_price_daily : b.rentalPriceDaily,
      b.rentalPriceWeekly === undefined ? v.rental_price_weekly : b.rentalPriceWeekly,
      b.rentalPriceMonthly === undefined ? v.rental_price_monthly : b.rentalPriceMonthly,
      b.marketPrice === undefined ? v.market_price : b.marketPrice,
      b.salePrice === undefined ? v.sale_price : b.salePrice,
      b.branchId === undefined ? v.branch_id : b.branchId, b.status ?? v.status,
      b.availableForRent ?? v.available_for_rent, b.availableForSale ?? v.available_for_sale,
      b.isFeatured ?? v.is_featured, b.vin ?? v.vin, b.plate ?? v.plate, req.p.id],
  );
  if (b.salePrice !== undefined && b.availableForSale !== false) {
    await query(
      `INSERT INTO sales_listings (vehicle_id,price,market_price,condition,status) VALUES ($1,$2,$3,$4,'active')
       ON CONFLICT (vehicle_id) DO UPDATE SET price = EXCLUDED.price, market_price = EXCLUDED.market_price,
         condition = EXCLUDED.condition, updated_at = now()`,
      [v.id, b.salePrice, b.marketPrice ?? v.market_price, b.condition ?? v.condition],
    );
  }
  await query(`INSERT INTO vehicle_history (vehicle_id,event,notes,actor_id) VALUES ($1,'updated','Updated in admin dashboard',$2)`, [v.id, req.user.id]);
  await audit({ actorId: req.user.id, action: 'vehicle.updated', entity: 'vehicle', entityId: v.id, ip: req.ip });
  res.json({ data: { vehicle: rows[0] } });
});

adminCatalogRouter.delete('/vehicles/:id', requirePermission('vehicles:archive'), validate({ params: z.object({ id: z.string().uuid() }) }), async (req, res) => {
  const { rows } = await query(
    `UPDATE vehicles SET status='archived', available_for_rent=false, available_for_sale=false WHERE id=$1 RETURNING id`,
    [req.p.id],
  );
  if (!rows.length) throw ApiError.notFound('Vehicle not found');
  await query(`UPDATE sales_listings SET status='archived' WHERE vehicle_id=$1`, [req.p.id]);
  await query(`INSERT INTO vehicle_history (vehicle_id,event,notes,actor_id) VALUES ($1,'archived','Archived in admin dashboard',$2)`, [req.p.id, req.user.id]);
  await audit({ actorId: req.user.id, action: 'vehicle.archived', entity: 'vehicle', entityId: req.p.id, ip: req.ip });
  res.json({ data: { ok: true } });
});

adminCatalogRouter.post('/vehicles/:id/history', requirePermission('fleet:manage'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    event: z.enum(['service', 'repair', 'inspection', 'mileage', 'note', 'transfer']),
    mileage: z.coerce.number().int().min(0).optional(),
    cost: z.coerce.number().min(0).optional(),
    notes: z.string().trim().max(1000).optional(),
  }),
}), async (req, res) => {
  const { rows } = await query(
    `INSERT INTO vehicle_history (vehicle_id,event,mileage,cost,notes,actor_id) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [req.p.id, req.body.event, req.body.mileage ?? null, req.body.cost ?? null, req.body.notes || null, req.user.id],
  );
  if (req.body.mileage) await query('UPDATE vehicles SET mileage = $1 WHERE id = $2', [req.body.mileage, req.p.id]);
  res.status(201).json({ data: { entry: rows[0] } });
});

/* ----------------------------------------------------------------- transfers */
adminCatalogRouter.get('/transfers', requirePermission('fleet:manage'), async (_req, res) => {
  const { rows } = await query(
    `SELECT t.*, v.make, v.model, v.year, v.plate, fb.name AS from_branch, tb.name AS to_branch,
            u.full_name AS requested_by_name
       FROM vehicle_transfers t JOIN vehicles v ON v.id = t.vehicle_id
       LEFT JOIN branches fb ON fb.id = t.from_branch_id
       LEFT JOIN branches tb ON tb.id = t.to_branch_id
       LEFT JOIN users u ON u.id = t.requested_by
      ORDER BY t.created_at DESC LIMIT 100`,
  );
  res.json({ data: rows });
});

adminCatalogRouter.post('/transfers', requirePermission('fleet:manage'), validate({
  body: z.object({ vehicleId: z.string().uuid(), toBranchId: z.string().uuid(), notes: z.string().trim().max(500).optional() }),
}), async (req, res) => {
  const vehicle = await one('SELECT * FROM vehicles WHERE id = $1', [req.body.vehicleId]);
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  const { rows } = await query(
    `INSERT INTO vehicle_transfers (vehicle_id, from_branch_id, to_branch_id, requested_by, notes)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [vehicle.id, vehicle.branch_id, req.body.toBranchId, req.user.id, req.body.notes || null],
  );
  await audit({ actorId: req.user.id, action: 'transfer.requested', entity: 'vehicle_transfer', entityId: rows[0].id, ip: req.ip });
  res.status(201).json({ data: { transfer: rows[0] } });
});

adminCatalogRouter.patch('/transfers/:id', requirePermission('fleet:manage'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({ status: z.enum(['approved', 'in_transit', 'completed', 'cancelled']) }),
}), async (req, res) => {
  const transfer = await one('SELECT * FROM vehicle_transfers WHERE id = $1', [req.p.id]);
  if (!transfer) throw ApiError.notFound('Transfer not found');
  const completed = req.body.status === 'completed';
  const { rows } = await query(
    `UPDATE vehicle_transfers SET status = $1,
       approved_by = CASE WHEN $1 IN ('approved','in_transit','completed') THEN $2 ELSE approved_by END,
       completed_at = CASE WHEN $1 = 'completed' THEN now() ELSE completed_at END
     WHERE id = $3 RETURNING *`,
    [req.body.status, req.user.id, transfer.id],
  );
  if (completed) {
    await query('UPDATE vehicles SET branch_id = $1 WHERE id = $2', [transfer.to_branch_id, transfer.vehicle_id]);
    await query(
      `INSERT INTO vehicle_history (vehicle_id,event,notes,actor_id) VALUES ($1,'transfer','Vehicle transferred between branches',$2)`,
      [transfer.vehicle_id, req.user.id],
    );
  }
  await audit({ actorId: req.user.id, action: `transfer.${req.body.status}`, entity: 'vehicle_transfer', entityId: transfer.id, ip: req.ip });
  res.json({ data: { transfer: rows[0] } });
});

/* ------------------------------------------------------------------- drivers */
adminCatalogRouter.get('/drivers', requirePermission('drivers:verify'), validate({ query: pageQuery.extend({
  status: z.enum(['unverified', 'pending', 'verified', 'rejected']).optional(),
  search: z.string().trim().max(120).optional(),
}) }), async (req, res) => {
  const q = req.q;
  const { limit, offset } = pager(q);
  const where = [];
  const params = [];
  const p = (v) => { params.push(v); return `$${params.length}`; };
  if (q.status) where.push(`d.status = ${p(q.status)}`);
  if (q.search) {
    const t = `%${q.search}%`;
    where.push(`(u.full_name ILIKE ${p(t)} OR u.email ILIKE ${p(t)} OR d.license_number ILIKE ${p(t)})`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows, total] = await Promise.all([
    query(
      `SELECT d.*, u.full_name, u.email, u.phone,
              (SELECT count(*)::int FROM driver_documents dd WHERE dd.driver_id = d.id) AS document_count
         FROM drivers d JOIN users u ON u.id = d.user_id ${clause}
        ORDER BY d.created_at DESC LIMIT ${p(limit)} OFFSET ${p(offset)}`,
      params,
    ),
    query(`SELECT count(*)::int AS total FROM drivers d JOIN users u ON u.id = d.user_id ${clause}`, params.slice(0, -2)),
  ]);
  res.json({ data: rows.rows, meta: meta(total.rows[0].total, q) });
});

adminCatalogRouter.get('/drivers/:id', requirePermission('drivers:verify'), validate({ params: z.object({ id: z.string().uuid() }) }), async (req, res) => {
  const driver = await one(
    `SELECT d.*, u.full_name, u.email, u.phone FROM drivers d JOIN users u ON u.id = d.user_id WHERE d.id = $1`,
    [req.p.id],
  );
  if (!driver) throw ApiError.notFound('Driver not found');
  const docs = await query('SELECT id, type, status, uploaded_at FROM driver_documents WHERE driver_id = $1 ORDER BY uploaded_at DESC', [driver.id]);
  res.json({ data: { driver, documents: docs.rows } });
});

adminCatalogRouter.patch('/drivers/:id', requirePermission('drivers:verify'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({ status: z.enum(['unverified', 'pending', 'verified', 'rejected']) }),
}), async (req, res) => {
  const { rows } = await query(
    `UPDATE drivers SET status = $1, verified_at = CASE WHEN $1 = 'verified' THEN now() ELSE verified_at END,
       verified_by = CASE WHEN $1 = 'verified' THEN $2 ELSE verified_by END WHERE id = $3 RETURNING *`,
    [req.body.status, req.user.id, req.p.id],
  );
  if (!rows.length) throw ApiError.notFound('Driver not found');
  await notify(rows[0].user_id, 'account', `Driver verification ${req.body.status}`,
    req.body.status === 'verified' ? 'Your driving licence has been verified. You can now book instantly.' : `Your verification status is now ${req.body.status}.`);
  await audit({ actorId: req.user.id, action: 'driver.status_changed', entity: 'driver', entityId: req.p.id, meta: { status: req.body.status }, ip: req.ip });
  res.json({ data: { driver: rows[0] } });
});

adminCatalogRouter.patch('/documents/:id', requirePermission('drivers:verify'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({ status: z.enum(['approved', 'rejected']) }),
}), async (req, res) => {
  const { rows } = await query('UPDATE driver_documents SET status = $1 WHERE id = $2 RETURNING *', [req.body.status, req.p.id]);
  if (!rows.length) throw ApiError.notFound('Document not found');
  await audit({ actorId: req.user.id, action: 'driver.document_reviewed', entity: 'driver_document', entityId: req.p.id, meta: { status: req.body.status }, ip: req.ip });
  res.json({ data: { document: rows[0] } });
});

/* -------------------------------------------------------------- reservations */
adminCatalogRouter.get('/reservations', requirePermission('reservations:read'), validate({ query: pageQuery.extend({
  status: z.string().trim().max(30).optional(),
  search: z.string().trim().max(120).optional(),
  branch: z.string().uuid().optional(),
  from: z.string().trim().max(30).optional(),
  to: z.string().trim().max(30).optional(),
}) }), async (req, res) => {
  const q = req.q;
  const { limit, offset } = pager(q);
  const where = [];
  const params = [];
  const p = (v) => { params.push(v); return `$${params.length}`; };
  if (q.status) where.push(`r.status = ${p(q.status)}`);
  if (q.branch) where.push(`r.pickup_branch_id = ${p(q.branch)}`);
  if (q.search) {
    const t = `%${q.search}%`;
    where.push(`(r.reference ILIKE ${p(t)} OR u.full_name ILIKE ${p(t)} OR u.email ILIKE ${p(t)} OR v.make ILIKE ${p(t)} OR v.model ILIKE ${p(t)})`);
  }
  if (q.from) where.push(`r.pickup_at >= ${p(q.from)}`);
  if (q.to) where.push(`r.return_at <= ${p(q.to)}`);
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows, total] = await Promise.all([
    query(
      `SELECT r.*, u.full_name AS customer_name, u.email AS customer_email,
              v.make, v.model, v.year, v.main_image, v.slug AS vehicle_slug, v.plate,
              b.name AS pickup_branch_name
         FROM reservations r JOIN users u ON u.id = r.user_id JOIN vehicles v ON v.id = r.vehicle_id
         LEFT JOIN branches b ON b.id = r.pickup_branch_id
         ${clause} ORDER BY r.created_at DESC LIMIT ${p(limit)} OFFSET ${p(offset)}`,
      params,
    ),
    query(
      `SELECT count(*)::int AS total FROM reservations r JOIN users u ON u.id = r.user_id JOIN vehicles v ON v.id = r.vehicle_id ${clause}`,
      params.slice(0, -2),
    ),
  ]);
  res.json({ data: rows.rows, meta: meta(total.rows[0].total, q) });
});

adminCatalogRouter.get('/reservations/:id', requirePermission('reservations:read'), validate({ params: z.object({ id: z.string().uuid() }) }), async (req, res) => {
  const reservation = await one(
    `SELECT r.*, u.full_name AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
            v.make, v.model, v.year, v.main_image, v.plate, v.slug AS vehicle_slug,
            pb.name AS pickup_branch_name, rb.name AS return_branch_name
       FROM reservations r JOIN users u ON u.id = r.user_id JOIN vehicles v ON v.id = r.vehicle_id
       LEFT JOIN branches pb ON pb.id = r.pickup_branch_id LEFT JOIN branches rb ON rb.id = r.return_branch_id
      WHERE r.id = $1`,
    [req.p.id],
  );
  if (!reservation) throw ApiError.notFound('Reservation not found');
  const [payments, contracts, inspections, driver] = await Promise.all([
    query(`SELECT * FROM payments WHERE related_type='reservation' AND related_id=$1 ORDER BY created_at DESC`, [reservation.id]),
    query(`SELECT * FROM rental_contracts WHERE reservation_id=$1`, [reservation.id]),
    query(`SELECT * FROM rental_inspections WHERE reservation_id=$1 ORDER BY created_at`, [reservation.id]),
    one(`SELECT d.*, u.full_name, u.email FROM drivers d JOIN users u ON u.id = d.user_id WHERE d.user_id = $1`, [reservation.user_id]),
  ]);
  res.json({ data: { reservation, payments: payments.rows, contracts: contracts.rows, inspections: inspections.rows, driver } });
});

const RES_STATUSES = ['requested', 'pending_verification', 'awaiting_payment', 'confirmed', 'ready_for_pickup', 'active', 'return_inspection', 'completed', 'cancelled', 'rejected', 'no_show'];

adminCatalogRouter.patch('/reservations/:id', requirePermission('reservations:write'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    status: z.enum(RES_STATUSES).optional(),
    adminNotes: z.string().trim().max(2000).optional(),
    pickupAt: z.string().min(10).optional(),
    returnAt: z.string().min(10).optional(),
  }),
}), async (req, res) => {
  const r = await one('SELECT * FROM reservations WHERE id = $1', [req.p.id]);
  if (!r) throw ApiError.notFound('Reservation not found');
  const status = req.body.status || r.status;
  if (status === 'active') await query(`UPDATE vehicles SET status='rented' WHERE id=$1`, [r.vehicle_id]);
  if (['completed', 'cancelled'].includes(status)) await query(`UPDATE vehicles SET status='available' WHERE id=$1 AND status='rented'`, [r.vehicle_id]);
  if (status === 'completed') await query('UPDATE vehicles SET rental_count = rental_count + 1 WHERE id = $1', [r.vehicle_id]);
  const { rows } = await query(
    `UPDATE reservations SET status=$1, admin_notes=COALESCE($2, admin_notes),
       pickup_at=COALESCE($3, pickup_at), return_at=COALESCE($4, return_at) WHERE id=$5 RETURNING *`,
    [status, req.body.adminNotes, req.body.pickupAt || null, req.body.returnAt || null, r.id],
  );
  if (req.body.status && req.body.status !== r.status) {
    await notify(r.user_id, 'reservation', `Reservation ${status.replace(/_/g, ' ')}`, `Your reservation ${r.reference} is now ${status.replace(/_/g, ' ')}.`);
  }
  await audit({ actorId: req.user.id, action: 'reservation.admin_updated', entity: 'reservation', entityId: r.id, meta: { status }, ip: req.ip });
  res.json({ data: { reservation: rows[0] } });
});

adminCatalogRouter.post('/reservations/:id/inspections', requirePermission('inspections:manage'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    type: z.enum(['pickup', 'return']),
    mileage: z.coerce.number().int().min(0),
    fuelLevel: z.coerce.number().int().min(0).max(100),
    damage: z.array(z.any()).max(40).optional().default([]),
    notes: z.string().trim().max(2000).optional(),
  }),
}), async (req, res) => {
  const r = await one('SELECT * FROM reservations WHERE id = $1', [req.p.id]);
  if (!r) throw ApiError.notFound('Reservation not found');
  const { rows } = await query(
    `INSERT INTO rental_inspections (reservation_id,type,mileage,fuel_level,damage,notes,inspector_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [r.id, req.body.type, req.body.mileage, req.body.fuelLevel, JSON.stringify(req.body.damage), req.body.notes || null, req.user.id],
  );
  await query('UPDATE vehicles SET mileage = GREATEST(mileage, $1) WHERE id = $2', [req.body.mileage, r.vehicle_id]);
  if (req.body.type === 'pickup') {
    await query(`UPDATE reservations SET status='active' WHERE id=$1`, [r.id]);
    await query(`UPDATE vehicles SET status='rented' WHERE id=$1`, [r.vehicle_id]);
  } else {
    await query(`UPDATE reservations SET status='completed' WHERE id=$1`, [r.id]);
    await query(`UPDATE vehicles SET status='available', rental_count = rental_count + 1 WHERE id=$1`, [r.vehicle_id]);
  }
  await notify(r.user_id, 'reservation', `${req.body.type === 'pickup' ? 'Pickup' : 'Return'} inspection recorded`, `Inspection for ${r.reference} was recorded.`);
  await audit({ actorId: req.user.id, action: `inspection.${req.body.type}`, entity: 'reservation', entityId: r.id, ip: req.ip });
  res.status(201).json({ data: { inspection: rows[0] } });
});

adminCatalogRouter.get('/reservations/:id/contract.pdf', requirePermission('contracts:manage'), validate({ params: z.object({ id: z.string().uuid() }) }), async (req, res) => {
  const reservation = await one('SELECT * FROM reservations WHERE id = $1', [req.p.id]);
  if (!reservation) throw ApiError.notFound('Reservation not found');
  const [vehicle, branch, user] = await Promise.all([
    one('SELECT * FROM vehicles WHERE id = $1', [reservation.vehicle_id]),
    reservation.pickup_branch_id ? one('SELECT * FROM branches WHERE id = $1', [reservation.pickup_branch_id]) : null,
    one('SELECT id, email, full_name FROM users WHERE id = $1', [reservation.user_id]),
  ]);
  const file = await generateContractPdf({ reservation, vehicle, branch, user });
  res.download(file, `${reservation.reference}.pdf`);
});

/* --------------------------------------------------------------------- sales */
adminCatalogRouter.get('/sales/listings', requirePermission('sales:read'), validate({ query: pageQuery.extend({
  status: z.string().trim().max(20).optional(),
  search: z.string().trim().max(120).optional(),
}) }), async (req, res) => {
  const q = req.q;
  const { limit, offset } = pager(q);
  const where = [];
  const params = [];
  const p = (v) => { params.push(v); return `$${params.length}`; };
  if (q.status) where.push(`sl.status = ${p(q.status)}`);
  if (q.search) {
    const t = `%${q.search}%`;
    where.push(`(v.make ILIKE ${p(t)} OR v.model ILIKE ${p(t)})`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows, total] = await Promise.all([
    query(
      `SELECT sl.*, v.make, v.model, v.year, v.main_image, v.category, v.condition AS vehicle_condition, v.branch_id, b.name AS branch_name
         FROM sales_listings sl JOIN vehicles v ON v.id = sl.vehicle_id LEFT JOIN branches b ON b.id = v.branch_id
         ${clause} ORDER BY sl.created_at DESC LIMIT ${p(limit)} OFFSET ${p(offset)}`,
      params,
    ),
    query(`SELECT count(*)::int AS total FROM sales_listings sl JOIN vehicles v ON v.id = sl.vehicle_id ${clause}`, params.slice(0, -2)),
  ]);
  res.json({ data: rows.rows, meta: meta(total.rows[0].total, q) });
});

adminCatalogRouter.post('/sales/listings', requirePermission('sales:write'), validate({
  body: z.object({
    vehicleId: z.string().uuid(),
    price: z.coerce.number().positive(),
    marketPrice: z.coerce.number().min(0).nullable().optional(),
    condition: z.enum(['new', 'used', 'certified']).default('new'),
    description: z.string().trim().max(3000).optional(),
    status: z.enum(['active', 'reserved', 'sold', 'archived']).default('active'),
  }),
}), async (req, res) => {
  const b = req.body;
  const vehicle = await one('SELECT id FROM vehicles WHERE id = $1', [b.vehicleId]);
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  const { rows } = await query(
    `INSERT INTO sales_listings (vehicle_id,price,market_price,condition,status,description)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (vehicle_id) DO UPDATE SET price=EXCLUDED.price, market_price=EXCLUDED.market_price,
       condition=EXCLUDED.condition, status=EXCLUDED.status, description=EXCLUDED.description, updated_at=now()
     RETURNING *`,
    [b.vehicleId, b.price, b.marketPrice ?? null, b.condition, b.status, b.description || null],
  );
  await query(`UPDATE vehicles SET available_for_sale = true, sale_price = $1, market_price = COALESCE($2, market_price) WHERE id = $3`,
    [b.price, b.marketPrice ?? null, b.vehicleId]);
  await audit({ actorId: req.user.id, action: 'sales.listing_saved', entity: 'sales_listing', entityId: rows[0].id, ip: req.ip });
  res.status(201).json({ data: { listing: rows[0] } });
});

adminCatalogRouter.patch('/sales/listings/:id', requirePermission('sales:write'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    price: z.coerce.number().positive().optional(),
    marketPrice: z.coerce.number().min(0).nullable().optional(),
    condition: z.enum(['new', 'used', 'certified']).optional(),
    status: z.enum(['active', 'reserved', 'sold', 'archived']).optional(),
    description: z.string().trim().max(3000).optional(),
  }),
}), async (req, res) => {
  const sl = await one('SELECT * FROM sales_listings WHERE id = $1', [req.p.id]);
  if (!sl) throw ApiError.notFound('Listing not found');
  const { rows } = await query(
    `UPDATE sales_listings SET price=$1, market_price=$2, condition=$3, status=$4, description=$5, updated_at=now()
     WHERE id=$6 RETURNING *`,
    [req.body.price ?? sl.price, req.body.marketPrice === undefined ? sl.market_price : req.body.marketPrice,
      req.body.condition ?? sl.condition, req.body.status ?? sl.status, req.body.description ?? sl.description, sl.id],
  );
  if (req.body.status === 'sold') {
    await query(`UPDATE vehicles SET status='sold', available_for_sale=false WHERE id=$1`, [sl.vehicle_id]);
  }
  await audit({ actorId: req.user.id, action: 'sales.listing_updated', entity: 'sales_listing', entityId: sl.id, meta: { status: rows[0].status }, ip: req.ip });
  res.json({ data: { listing: rows[0] } });
});

adminCatalogRouter.get('/sales/enquiries', requirePermission('sales:read'), validate({ query: pageQuery.extend({
  status: z.string().trim().max(20).optional(),
}) }), async (req, res) => {
  const q = req.q;
  const { limit, offset } = pager(q);
  const where = [];
  const params = [];
  const p = (v) => { params.push(v); return `$${params.length}`; };
  if (q.status) where.push(`e.status = ${p(q.status)}`);
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows, total] = await Promise.all([
    query(
      `SELECT e.*, v.make, v.model, v.year, a.full_name AS assigned_name
         FROM sales_enquiries e LEFT JOIN vehicles v ON v.id = e.vehicle_id
         LEFT JOIN users a ON a.id = e.assigned_to ${clause}
        ORDER BY e.created_at DESC LIMIT ${p(limit)} OFFSET ${p(offset)}`,
      params,
    ),
    query(`SELECT count(*)::int AS total FROM sales_enquiries e ${clause}`, params.slice(0, -2)),
  ]);
  res.json({ data: rows.rows, meta: meta(total.rows[0].total, q) });
});

adminCatalogRouter.patch('/sales/enquiries/:id', requirePermission('sales:manage'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    status: z.enum(['new', 'contacted', 'qualified', 'closed', 'lost']).optional(),
    response: z.string().trim().max(4000).optional(),
    assignedTo: z.string().uuid().nullable().optional(),
  }),
}), async (req, res) => {
  const e = await one('SELECT * FROM sales_enquiries WHERE id = $1', [req.p.id]);
  if (!e) throw ApiError.notFound('Enquiry not found');
  if (req.body.response && req.body.response !== e.response) {
    await sendEmail({
      to: e.email,
      subject: 'Your Crown Drive vehicle enquiry',
      replyTo: config.email.contactReceiver,
      html: `<div style="font-family:Arial;padding:24px;background:#0b0b0b;color:#f5f5f5">
        <h2 style="color:#C8A24A">Hello ${e.name}</h2>
        <p style="white-space:pre-wrap">${req.body.response.replace(/[<>]/g, '')}</p>
        <p style="color:#888;font-size:12px">Crown Drive Sales Team</p></div>`,
    });
  }
  const { rows } = await query(
    `UPDATE sales_enquiries SET status=COALESCE($1,status), response=COALESCE($2,response), assigned_to=COALESCE($3,assigned_to) WHERE id=$4 RETURNING *`,
    [req.body.status, req.body.response, req.body.assignedTo, e.id],
  );
  await audit({ actorId: req.user.id, action: 'sales.enquiry_updated', entity: 'sales_enquiry', entityId: e.id, meta: { status: rows[0].status }, ip: req.ip });
  res.json({ data: { enquiry: rows[0] } });
});

adminCatalogRouter.get('/sales/orders', requirePermission('sales:read'), validate({ query: pageQuery.extend({
  status: z.string().trim().max(30).optional(),
  search: z.string().trim().max(120).optional(),
}) }), async (req, res) => {
  const q = req.q;
  const { limit, offset } = pager(q);
  const where = [];
  const params = [];
  const p = (v) => { params.push(v); return `$${params.length}`; };
  if (q.status) where.push(`o.status = ${p(q.status)}`);
  if (q.search) {
    const t = `%${q.search}%`;
    where.push(`(o.reference ILIKE ${p(t)} OR u.full_name ILIKE ${p(t)} OR u.email ILIKE ${p(t)})`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows, total] = await Promise.all([
    query(
      `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email, v.make, v.model, v.year, v.main_image
         FROM sales_orders o JOIN users u ON u.id = o.user_id JOIN vehicles v ON v.id = o.vehicle_id
         ${clause} ORDER BY o.created_at DESC LIMIT ${p(limit)} OFFSET ${p(offset)}`,
      params,
    ),
    query(`SELECT count(*)::int AS total FROM sales_orders o JOIN users u ON u.id = o.user_id ${clause}`, params.slice(0, -2)),
  ]);
  res.json({ data: rows.rows, meta: meta(total.rows[0].total, q) });
});

adminCatalogRouter.patch('/sales/orders/:id', requirePermission('sales:manage'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    status: z.enum(['pending', 'deposit_paid', 'paid', 'ready_for_pickup', 'delivered', 'completed', 'cancelled']).optional(),
    paymentStatus: z.enum(['unpaid', 'deposit', 'paid', 'refunded']).optional(),
    branchId: z.string().uuid().nullable().optional(),
  }),
}), async (req, res) => {
  const o = await one('SELECT * FROM sales_orders WHERE id = $1', [req.p.id]);
  if (!o) throw ApiError.notFound('Sales order not found');
  const { rows } = await query(
    `UPDATE sales_orders SET status=COALESCE($1,status), payment_status=COALESCE($2,payment_status),
       branch_id=COALESCE($3,branch_id) WHERE id=$4 RETURNING *`,
    [req.body.status, req.body.paymentStatus, req.body.branchId, o.id],
  );
  if (req.body.status === 'completed' || req.body.status === 'delivered') {
    await query(`UPDATE vehicles SET status='sold', available_for_sale=false WHERE id=$1`, [o.vehicle_id]);
    await query(`UPDATE sales_listings SET status='sold' WHERE vehicle_id=$1`, [o.vehicle_id]);
  }
  await notify(o.user_id, 'sales', 'Sales order updated', `Your vehicle order ${o.reference} is now ${rows[0].status.replace(/_/g, ' ')}.`);
  await audit({ actorId: req.user.id, action: 'sales.order_updated', entity: 'sales_order', entityId: o.id, meta: req.body, ip: req.ip });
  res.json({ data: { order: rows[0] } });
});

/* ---------------------------------------------------------------------- shop */
adminCatalogRouter.get('/product-categories', requirePermission('products:read'), async (_req, res) => {
  const { rows } = await query(
    `SELECT c.*, (SELECT count(*)::int FROM products p WHERE p.category_id = c.id) AS product_count
       FROM product_categories c ORDER BY c.sort_order, c.name`,
  );
  res.json({ data: rows });
});

adminCatalogRouter.post('/product-categories', requirePermission('products:write'), validate({
  body: z.object({
    name: z.string().trim().min(2).max(80),
    description: z.string().trim().max(500).optional(),
    sortOrder: z.coerce.number().int().min(0).optional(),
    image: z.string().trim().max(500).optional(),
  }),
}), async (req, res) => {
  const slug = slugify(req.body.name);
  const { rows } = await query(
    `INSERT INTO product_categories (slug,name,description,sort_order,image) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [slug, req.body.name, req.body.description || null, req.body.sortOrder ?? 0, req.body.image || null],
  );
  res.status(201).json({ data: { category: rows[0] } });
});

adminCatalogRouter.patch('/product-categories/:id', requirePermission('products:write'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(500).optional(),
    sortOrder: z.coerce.number().int().min(0).optional(),
    image: z.string().trim().max(500).optional(),
  }),
}), async (req, res) => {
  const c = await one('SELECT * FROM product_categories WHERE id = $1', [req.p.id]);
  if (!c) throw ApiError.notFound('Category not found');
  const { rows } = await query(
    `UPDATE product_categories SET name=$1, description=$2, sort_order=$3, image=$4 WHERE id=$5 RETURNING *`,
    [req.body.name ?? c.name, req.body.description ?? c.description, req.body.sortOrder ?? c.sort_order, req.body.image ?? c.image, c.id],
  );
  res.json({ data: { category: rows[0] } });
});

adminCatalogRouter.get('/products', requirePermission('products:read'), validate({ query: pageQuery.extend({
  search: z.string().trim().max(120).optional(),
  status: z.string().trim().max(20).optional(),
  category: z.string().uuid().optional(),
}) }), async (req, res) => {
  const q = req.q;
  const { limit, offset } = pager(q);
  const where = [];
  const params = [];
  const p = (v) => { params.push(v); return `$${params.length}`; };
  if (q.search) {
    const t = `%${q.search}%`;
    where.push(`(p.name ILIKE ${p(t)} OR p.sku ILIKE ${p(t)})`);
  }
  if (q.status) where.push(`p.status = ${p(q.status)}`);
  if (q.category) where.push(`p.category_id = ${p(q.category)}`);
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows, total] = await Promise.all([
    query(
      `SELECT p.*, c.name AS category_name FROM products p LEFT JOIN product_categories c ON c.id = p.category_id
       ${clause} ORDER BY p.created_at DESC LIMIT ${p(limit)} OFFSET ${p(offset)}`,
      params,
    ),
    query(`SELECT count(*)::int AS total FROM products p ${clause}`, params.slice(0, -2)),
  ]);
  res.json({ data: rows.rows, meta: meta(total.rows[0].total, q) });
});

const productSchema = z.object({
  name: z.string().trim().min(2).max(160),
  categoryId: z.string().uuid().nullable().optional(),
  description: z.string().trim().max(4000).optional().or(z.literal('')),
  price: z.coerce.number().positive(),
  compareAtPrice: z.coerce.number().min(0).nullable().optional(),
  stock: z.coerce.number().int().min(0),
  sku: z.string().trim().max(60).optional().or(z.literal('')),
  images: z.array(z.string().max(600)).max(12).default([]),
  specs: z.record(z.any()).optional().default({}),
  featured: z.boolean().default(false),
  status: z.enum(['active', 'draft', 'archived']).default('active'),
});

adminCatalogRouter.post('/products', requirePermission('products:write'), validate({ body: productSchema }), async (req, res) => {
  const b = req.body;
  const base = slugify(b.name);
  const existing = await one('SELECT 1 FROM products WHERE slug = $1', [base]);
  const slug = existing ? `${base}-${Date.now().toString(36)}` : base;
  const sku = b.sku || `ALX-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const { rows } = await query(
    `INSERT INTO products (slug,name,sku,category_id,description,price,compare_at_price,stock,images,specs,featured,status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
    [slug, b.name, sku, b.categoryId || null, b.description || null, b.price, b.compareAtPrice ?? null,
      b.stock, JSON.stringify(b.images), JSON.stringify(b.specs), b.featured, b.status],
  );
  await audit({ actorId: req.user.id, action: 'product.created', entity: 'product', entityId: rows[0].id, ip: req.ip });
  res.status(201).json({ data: { product: rows[0] } });
});

adminCatalogRouter.patch('/products/:id', requirePermission('products:write'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: productSchema.partial(),
}), async (req, res) => {
  const p = await one('SELECT * FROM products WHERE id = $1', [req.p.id]);
  if (!p) throw ApiError.notFound('Product not found');
  const b = req.body;
  const { rows } = await query(
    `UPDATE products SET name=$1, category_id=$2, description=$3, price=$4, compare_at_price=$5,
       stock=$6, sku=$7, images=$8, specs=$9, featured=$10, status=$11 WHERE id=$12 RETURNING *`,
    [b.name ?? p.name, b.categoryId === undefined ? p.category_id : b.categoryId, b.description ?? p.description,
      b.price ?? p.price, b.compareAtPrice === undefined ? p.compare_at_price : b.compareAtPrice,
      b.stock ?? p.stock, b.sku || p.sku, JSON.stringify(b.images ?? p.images), JSON.stringify(b.specs ?? p.specs),
      b.featured ?? p.featured, b.status ?? p.status, p.id],
  );
  await audit({ actorId: req.user.id, action: 'product.updated', entity: 'product', entityId: p.id, ip: req.ip });
  res.json({ data: { product: rows[0] } });
});

adminCatalogRouter.delete('/products/:id', requirePermission('products:write'), validate({ params: z.object({ id: z.string().uuid() }) }), async (req, res) => {
  await query(`UPDATE products SET status='archived' WHERE id=$1`, [req.p.id]);
  res.json({ data: { ok: true } });
});

adminCatalogRouter.get('/coupons', requirePermission('coupons:manage'), async (_req, res) => {
  const { rows } = await query('SELECT * FROM coupons ORDER BY created_at DESC');
  res.json({ data: rows });
});

adminCatalogRouter.post('/coupons', requirePermission('coupons:manage'), validate({
  body: z.object({
    code: z.string().trim().min(3).max(40),
    type: z.enum(['percent', 'fixed']),
    value: z.coerce.number().positive(),
    minSubtotal: z.coerce.number().min(0).default(0),
    expiresAt: z.string().min(4).nullable().optional(),
    usageLimit: z.coerce.number().int().min(1).nullable().optional(),
    active: z.boolean().default(true),
  }),
}), async (req, res) => {
  const b = req.body;
  if (b.type === 'percent' && b.value > 100) throw ApiError.badRequest('A percentage discount cannot exceed 100%');
  const { rows } = await query(
    `INSERT INTO coupons (code,type,value,min_subtotal,expires_at,usage_limit,active) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [b.code.toUpperCase(), b.type, b.value, b.minSubtotal, b.expiresAt || null, b.usageLimit || null, b.active],
  );
  res.status(201).json({ data: { coupon: rows[0] } });
});

adminCatalogRouter.patch('/coupons/:id', requirePermission('coupons:manage'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    value: z.coerce.number().positive().optional(),
    minSubtotal: z.coerce.number().min(0).optional(),
    expiresAt: z.string().nullable().optional(),
    usageLimit: z.coerce.number().int().min(1).nullable().optional(),
    active: z.boolean().optional(),
  }),
}), async (req, res) => {
  const c = await one('SELECT * FROM coupons WHERE id = $1', [req.p.id]);
  if (!c) throw ApiError.notFound('Coupon not found');
  const { rows } = await query(
    `UPDATE coupons SET value=$1, min_subtotal=$2, expires_at=$3, usage_limit=$4, active=$5 WHERE id=$6 RETURNING *`,
    [req.body.value ?? c.value, req.body.minSubtotal ?? c.min_subtotal,
      req.body.expiresAt === undefined ? c.expires_at : req.body.expiresAt,
      req.body.usageLimit === undefined ? c.usage_limit : req.body.usageLimit, req.body.active ?? c.active, c.id],
  );
  res.json({ data: { coupon: rows[0] } });
});

adminCatalogRouter.get('/orders', requirePermission('orders:read'), validate({ query: pageQuery.extend({
  status: z.string().trim().max(30).optional(),
  search: z.string().trim().max(120).optional(),
}) }), async (req, res) => {
  const q = req.q;
  const { limit, offset } = pager(q);
  const where = [];
  const params = [];
  const p = (v) => { params.push(v); return `$${params.length}`; };
  if (q.status) where.push(`o.status = ${p(q.status)}`);
  if (q.search) {
    const t = `%${q.search}%`;
    where.push(`(o.reference ILIKE ${p(t)} OR u.full_name ILIKE ${p(t)} OR u.email ILIKE ${p(t)})`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows, total] = await Promise.all([
    query(
      `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email,
              (SELECT count(*)::int FROM order_items oi WHERE oi.order_id = o.id) AS item_count
         FROM product_orders o JOIN users u ON u.id = o.user_id ${clause}
        ORDER BY o.created_at DESC LIMIT ${p(limit)} OFFSET ${p(offset)}`,
      params,
    ),
    query(`SELECT count(*)::int AS total FROM product_orders o JOIN users u ON u.id = o.user_id ${clause}`, params.slice(0, -2)),
  ]);
  res.json({ data: rows.rows, meta: meta(total.rows[0].total, q) });
});

adminCatalogRouter.get('/orders/:id', requirePermission('orders:read'), validate({ params: z.object({ id: z.string().uuid() }) }), async (req, res) => {
  const order = await one(
    `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email FROM product_orders o
       JOIN users u ON u.id = o.user_id WHERE o.id = $1`,
    [req.p.id],
  );
  if (!order) throw ApiError.notFound('Order not found');
  const [items, payments] = await Promise.all([
    query('SELECT * FROM order_items WHERE order_id = $1', [order.id]),
    query(`SELECT * FROM payments WHERE related_type='product_order' AND related_id=$1 ORDER BY created_at DESC`, [order.id]),
  ]);
  res.json({ data: { order, items: items.rows, payments: payments.rows } });
});

adminCatalogRouter.patch('/orders/:id', requirePermission('orders:write'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    status: z.enum(['pending', 'paid', 'processing', 'shipped', 'ready_for_pickup', 'completed', 'cancelled', 'refunded']).optional(),
    trackingNumber: z.string().trim().max(80).nullable().optional(),
  }),
}), async (req, res) => {
  const o = await one('SELECT * FROM product_orders WHERE id = $1', [req.p.id]);
  if (!o) throw ApiError.notFound('Order not found');
  const { rows } = await query(
    `UPDATE product_orders SET status=COALESCE($1,status), tracking_number=COALESCE($2,tracking_number) WHERE id=$3 RETURNING *`,
    [req.body.status, req.body.trackingNumber, o.id],
  );
  if (req.body.status === 'cancelled' && o.status !== 'cancelled') {
    const items = await query('SELECT * FROM order_items WHERE order_id = $1', [o.id]);
    for (const item of items.rows) {
      if (item.product_id) await query('UPDATE products SET stock = stock + $1 WHERE id = $2', [item.qty, item.product_id]);
    }
  }
  if (req.body.status) await notify(o.user_id, 'order', 'Order updated', `Your order ${o.reference} is now ${req.body.status.replace(/_/g, ' ')}.`);
  await audit({ actorId: req.user.id, action: 'order.admin_updated', entity: 'product_order', entityId: o.id, meta: req.body, ip: req.ip });
  res.json({ data: { order: rows[0] } });
});

/* ------------------------------------------------------------------ payments */
adminCatalogRouter.get('/payments', requirePermission('payments:read'), validate({ query: pageQuery.extend({
  status: z.string().trim().max(30).optional(),
  provider: z.string().trim().max(20).optional(),
  search: z.string().trim().max(120).optional(),
}) }), async (req, res) => {
  const q = req.q;
  const { limit, offset } = pager(q);
  const where = [];
  const params = [];
  const p = (v) => { params.push(v); return `$${params.length}`; };
  if (q.status) where.push(`p.status = ${p(q.status)}`);
  if (q.provider) where.push(`p.provider = ${p(q.provider)}`);
  if (q.search) {
    const t = `%${q.search}%`;
    where.push(`(p.reference ILIKE ${p(t)} OR u.email ILIKE ${p(t)} OR u.full_name ILIKE ${p(t)})`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows, total, summary] = await Promise.all([
    query(
      `SELECT p.*, u.full_name AS customer_name, u.email AS customer_email
         FROM payments p LEFT JOIN users u ON u.id = p.user_id ${clause}
        ORDER BY p.created_at DESC LIMIT ${p(limit)} OFFSET ${p(offset)}`,
      params,
    ),
    query(`SELECT count(*)::int AS total FROM payments p LEFT JOIN users u ON u.id = p.user_id ${clause}`, params.slice(0, -2)),
    query(`SELECT coalesce(sum(amount) FILTER (WHERE status='paid'),0) AS paid,
                  coalesce(sum(amount) FILTER (WHERE status='refunded'),0) AS refunded,
                  coalesce(sum(amount) FILTER (WHERE status='pending'),0) AS pending,
                  count(*)::int AS count FROM payments`),
  ]);
  res.json({
    data: rows.rows,
    meta: meta(total.rows[0].total, q),
    summary: { paid: round(summary.rows[0].paid), refunded: round(summary.rows[0].refunded), pending: round(summary.rows[0].pending), count: summary.rows[0].count },
  });
});

/* ------------------------------------------------------------------- contact */
adminCatalogRouter.get('/contact', requirePermission('contact:read'), validate({ query: pageQuery.extend({
  status: z.string().trim().max(20).optional(),
  search: z.string().trim().max(120).optional(),
}) }), async (req, res) => {
  const q = req.q;
  const { limit, offset } = pager(q);
  const where = [];
  const params = [];
  const p = (v) => { params.push(v); return `$${params.length}`; };
  if (q.status) where.push(`c.status = ${p(q.status)}`);
  if (q.search) {
    const t = `%${q.search}%`;
    where.push(`(c.name ILIKE ${p(t)} OR c.email ILIKE ${p(t)} OR c.subject ILIKE ${p(t)})`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows, total] = await Promise.all([
    query(
      `SELECT c.*, u.full_name AS assigned_name FROM contact_messages c LEFT JOIN users u ON u.id = c.assigned_to
       ${clause} ORDER BY c.created_at DESC LIMIT ${p(limit)} OFFSET ${p(offset)}`,
      params,
    ),
    query(`SELECT count(*)::int AS total FROM contact_messages c ${clause}`, params.slice(0, -2)),
  ]);
  res.json({ data: rows.rows, meta: meta(total.rows[0].total, q) });
});

adminCatalogRouter.patch('/contact/:id', requirePermission('contact:write'), validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    status: z.enum(['new', 'read', 'assigned', 'replied', 'archived']).optional(),
    response: z.string().trim().max(6000).optional(),
    assignedTo: z.string().uuid().nullable().optional(),
    sendReply: z.boolean().optional(),
  }),
}), async (req, res) => {
  const msg = await one('SELECT * FROM contact_messages WHERE id = $1', [req.p.id]);
  if (!msg) throw ApiError.notFound('Message not found');
  let emailStatus = msg.email_status;
  if (req.body.sendReply && req.body.response) {
    const delivery = await sendEmail({
      to: msg.email,
      subject: `Re: ${msg.subject}`,
      replyTo: config.email.contactReceiver,
      html: `<div style="font-family:Arial;padding:24px;background:#0b0b0b;color:#f5f5f5">
        <p>Hello ${msg.name},</p>
        <p style="white-space:pre-wrap">${req.body.response.replace(/[<>]/g, '')}</p>
        <p style="color:#888;font-size:12px">Crown Drive Support</p></div>`,
    });
    if (delivery.status === 'failed') throw new ApiError(503, 'Email delivery failed. Please reply from your inbox.', 'EMAIL_FAILED');
    emailStatus = delivery.status;
  }
  const { rows } = await query(
    `UPDATE contact_messages SET status=COALESCE($1,status), response=COALESCE($2,response),
       assigned_to=COALESCE($3,assigned_to), email_status=$4 WHERE id=$5 RETURNING *`,
    [req.body.status || (req.body.sendReply ? 'replied' : null), req.body.response, req.body.assignedTo, emailStatus, msg.id],
  );
  await audit({ actorId: req.user.id, action: 'contact.updated', entity: 'contact_message', entityId: msg.id, meta: { status: rows[0].status }, ip: req.ip });
  res.json({ data: { message: rows[0] } });
});
