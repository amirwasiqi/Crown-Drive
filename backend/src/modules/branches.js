import { Router } from 'express';
import { query, one } from '../db/pool.js';
import { ApiError } from '../utils/http.js';

export const branchesRouter = Router();

// The detail page only previews 12 vehicles. Count the full inventory for both views.
const branchWithCounts = `SELECT b.*,
  (SELECT count(*)::int FROM vehicles v WHERE v.branch_id = b.id AND v.available_for_rent = true AND v.status NOT IN ('archived','sold')) AS rental_fleet,
  (SELECT count(*)::int FROM vehicles v WHERE v.branch_id = b.id AND v.available_for_sale = true AND v.status NOT IN ('archived','sold')) AS sales_inventory
  FROM branches b`;

branchesRouter.get('/', async (_req, res) => {
  const { rows } = await query(
    `${branchWithCounts}
      WHERE b.status <> 'inactive'
      ORDER BY b.state, b.city`,
  );
  res.json({ data: rows });
});

branchesRouter.get('/:slug', async (req, res) => {
  const branch = await one(`${branchWithCounts} WHERE b.slug = $1`, [req.params.slug]);
  if (!branch) throw ApiError.notFound('Branch not found');
  const fleet = await query(
    `SELECT id, slug, make, model, year, category, main_image, images, rental_price_daily,
            available_for_rent, available_for_sale, rating, seats, transmission, fuel_type
       FROM vehicles WHERE branch_id = $1 AND status NOT IN ('archived','sold')
      ORDER BY is_featured DESC, rating DESC LIMIT 12`,
    [branch.id],
  );
  res.json({ data: { branch, fleet: fleet.rows } });
});
