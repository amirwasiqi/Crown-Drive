import { Router } from 'express';
import { z } from 'zod';
import { query, one } from '../db/pool.js';
import { validate } from '../middleware/validate.js';
import { ApiError } from '../utils/http.js';

export const productsRouter = Router();

const listQuery = z.object({
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  featured: z.enum(['true', 'false']).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'rating', 'name']).optional().default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(60).optional().default(12),
});

productsRouter.get('/categories', async (_req, res) => {
  const { rows } = await query(
    `SELECT c.*, (SELECT count(*)::int FROM products p WHERE p.category_id = c.id AND p.status = 'active') AS product_count
       FROM product_categories c ORDER BY c.sort_order, c.name`,
  );
  res.json({ data: rows });
});

productsRouter.get('/', validate({ query: listQuery }), async (req, res) => {
  const q = req.q;
  const where = [`p.status = 'active'`];
  const params = [];
  const p = (v) => { params.push(v); return `$${params.length}`; };

  if (q.search) {
    const t = `%${q.search}%`;
    where.push(`(p.name ILIKE ${p(t)} OR p.description ILIKE ${p(t)})`);
  }
  if (q.category) where.push(`c.slug = ${p(q.category)}`);
  if (q.minPrice !== undefined) where.push(`p.price >= ${p(q.minPrice)}`);
  if (q.maxPrice !== undefined) where.push(`p.price <= ${p(q.maxPrice)}`);
  if (q.featured === 'true') where.push('p.featured = true');

  const orderBy = {
    newest: 'p.created_at DESC',
    price_asc: 'p.price ASC',
    price_desc: 'p.price DESC',
    rating: 'p.rating DESC',
    name: 'p.name ASC',
  }[q.sort];

  const offset = (q.page - 1) * q.limit;
  const clause = where.join(' AND ');
  const [rows, total] = await Promise.all([
    query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
         FROM products p LEFT JOIN product_categories c ON c.id = p.category_id
        WHERE ${clause} ORDER BY ${orderBy} LIMIT ${p(q.limit)} OFFSET ${p(offset)}`,
      params,
    ),
    query(
      `SELECT count(*)::int AS total FROM products p LEFT JOIN product_categories c ON c.id = p.category_id WHERE ${clause}`,
      params.slice(0, -2),
    ),
  ]);
  res.json({
    data: rows.rows,
    meta: { total: total.rows[0].total, page: q.page, limit: q.limit, pages: Math.max(1, Math.ceil(total.rows[0].total / q.limit)) },
  });
});

productsRouter.get('/:slug', async (req, res) => {
  const product = await one(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p LEFT JOIN product_categories c ON c.id = p.category_id
      WHERE p.slug = $1 AND p.status = 'active'`,
    [req.params.slug],
  );
  if (!product) throw ApiError.notFound('Product not found');
  const related = await query(
    `SELECT id, slug, name, price, compare_at_price, images, rating, stock
       FROM products WHERE category_id = $1 AND id <> $2 AND status = 'active'
      ORDER BY featured DESC, rating DESC LIMIT 4`,
    [product.category_id, product.id],
  );
  res.json({ data: { product, related: related.rows } });
});
