import { Router } from 'express';
import { z } from 'zod';
import { query, one } from '../db/pool.js';
import { validate } from '../middleware/validate.js';
import { optionalAuth } from '../middleware/auth.js';
import { ApiError } from '../utils/http.js';

export const vehiclesRouter = Router();

const listQuery = z.object({
  mode: z.enum(['rent', 'sale', 'all']).optional().default('all'),
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().max(60).optional(),
  transmission: z.string().trim().max(40).optional(),
  fuel: z.string().trim().max(40).optional(),
  seats: z.coerce.number().int().min(1).max(20).optional(),
  branch: z.string().uuid().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  featured: z.enum(['true', 'false']).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'rating', 'year_desc']).optional().default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(60).optional().default(12),
});

const availabilityQuery = z.object({
  pickup: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)),
  return: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)),
});

const BUSY_STATUSES = ['confirmed', 'ready_for_pickup', 'active', 'return_inspection'];

vehiclesRouter.get('/', validate({ query: listQuery }), async (req, res) => {
  const q = req.q;
  const where = [];
  const params = [];
  const p = (v) => { params.push(v); return `$${params.length}`; };

  if (q.mode === 'rent') where.push('v.available_for_rent = true AND v.status NOT IN (\'archived\',\'sold\',\'maintenance\')');
  if (q.mode === 'sale') where.push('v.available_for_sale = true AND v.status NOT IN (\'archived\',\'sold\')');
  if (q.category) where.push(`v.category = ${p(q.category)}`);
  if (q.transmission) where.push(`v.transmission = ${p(q.transmission)}`);
  if (q.fuel) where.push(`v.fuel_type = ${p(q.fuel)}`);
  if (q.seats) where.push(`v.seats >= ${p(q.seats)}`);
  if (q.branch) where.push(`v.branch_id = ${p(q.branch)}`);
  if (q.featured === 'true') where.push('v.is_featured = true');
  if (q.search) {
    const term = `%${q.search}%`;
    where.push(`(v.make ILIKE ${p(term)} OR v.model ILIKE ${p(term)} OR v.category ILIKE ${p(term)} OR (v.make || ' ' || v.model) ILIKE ${p(term)})`);
  }
  if (q.mode === 'sale') {
    if (q.minPrice !== undefined) where.push(`v.sale_price >= ${p(q.minPrice)}`);
    if (q.maxPrice !== undefined) where.push(`v.sale_price <= ${p(q.maxPrice)}`);
  } else {
    if (q.minPrice !== undefined) where.push(`v.rental_price_daily >= ${p(q.minPrice)}`);
    if (q.maxPrice !== undefined) where.push(`v.rental_price_daily <= ${p(q.maxPrice)}`);
  }

  const orderBy = {
    newest: 'v.created_at DESC',
    price_asc: q.mode === 'sale' ? 'v.sale_price ASC NULLS LAST' : 'v.rental_price_daily ASC NULLS LAST',
    price_desc: q.mode === 'sale' ? 'v.sale_price DESC NULLS LAST' : 'v.rental_price_daily DESC NULLS LAST',
    rating: 'v.rating DESC',
    year_desc: 'v.year DESC, v.make ASC',
  }[q.sort];

  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const offset = (q.page - 1) * q.limit;

  const [rows, total] = await Promise.all([
    query(
      `SELECT v.*, b.name AS branch_name, b.city AS branch_city, b.state AS branch_state
         FROM vehicles v LEFT JOIN branches b ON b.id = v.branch_id
         ${clause} ORDER BY ${orderBy} LIMIT ${p(q.limit)} OFFSET ${p(offset)}`,
      params,
    ),
    query(`SELECT count(*)::int AS total FROM vehicles v ${clause}`, params.slice(0, -2)),
  ]);

  res.json({
    data: rows.rows,
    meta: {
      total: total.rows[0].total,
      page: q.page,
      limit: q.limit,
      pages: Math.max(1, Math.ceil(total.rows[0].total / q.limit)),
    },
  });
});

vehiclesRouter.get('/filters', async (_req, res) => {
  const [cats, fuels, trans, branches, price] = await Promise.all([
    query('SELECT category, count(*)::int AS count FROM vehicles WHERE available_for_rent = true AND status NOT IN (\'archived\',\'sold\') GROUP BY category ORDER BY category'),
    query('SELECT DISTINCT fuel_type FROM vehicles ORDER BY fuel_type'),
    query('SELECT DISTINCT transmission FROM vehicles ORDER BY transmission'),
    query('SELECT id, name, city, state FROM branches WHERE status = \'active\' ORDER BY name'),
    query('SELECT min(rental_price_daily) AS min_rent, max(rental_price_daily) AS max_rent, min(sale_price) AS min_sale, max(sale_price) AS max_sale FROM vehicles'),
  ]);
  res.json({
    data: {
      categories: cats.rows,
      fuels: fuels.rows.map((r) => r.fuel_type),
      transmissions: trans.rows.map((r) => r.transmission),
      branches: branches.rows,
      prices: price.rows[0],
    },
  });
});

vehiclesRouter.get('/:slug', optionalAuth, async (req, res) => {
  const vehicle = await one(
    `SELECT v.*, b.name AS branch_name, b.city AS branch_city, b.state AS branch_state,
            b.address AS branch_address, b.phone AS branch_phone, b.slug AS branch_slug
       FROM vehicles v LEFT JOIN branches b ON b.id = v.branch_id
      WHERE v.slug = $1`,
    [req.params.slug],
  );
  if (!vehicle) throw ApiError.notFound('Vehicle not found');

  await query('UPDATE vehicles SET views = views + 1 WHERE id = $1', [vehicle.id]);

  const similar = await query(
    `SELECT id, slug, make, model, year, category, main_image, images, rental_price_daily, sale_price,
            available_for_rent, available_for_sale, rating, seats, transmission, fuel_type
       FROM vehicles
      WHERE category = $1 AND id <> $2 AND status NOT IN ('archived','sold')
      ORDER BY rating DESC LIMIT 4`,
    [vehicle.category, vehicle.id],
  );

  let isFavorite = false;
  if (req.user) {
    const fav = await one('SELECT 1 FROM favorites WHERE user_id = $1 AND vehicle_id = $2', [req.user.id, vehicle.id]);
    isFavorite = Boolean(fav);
  }

  res.json({ data: { vehicle, similar: similar.rows, isFavorite } });
});

vehiclesRouter.get('/:id/availability', validate({ query: availabilityQuery }), async (req, res) => {
  const pickup = new Date(req.q.pickup);
  const ret = new Date(req.q.return);
  if (Number.isNaN(pickup.getTime()) || Number.isNaN(ret.getTime()) || ret <= pickup) {
    throw ApiError.badRequest('Invalid pickup/return dates');
  }
  const conflict = await one(
    `SELECT id, reference, pickup_at, return_at FROM reservations
      WHERE vehicle_id = $1 AND status = ANY($2::text[])
        AND pickup_at < $4 AND return_at > $3
      LIMIT 1`,
    [req.params.id, BUSY_STATUSES, pickup.toISOString(), ret.toISOString()],
  );
  res.json({ data: { available: !conflict, conflict: conflict || null } });
});

export const vehicleAvailabilityQuery = availabilityQuery;
export const BUSY_RESERVATION_STATUSES = BUSY_STATUSES;
