import { Router } from 'express';
import { z } from 'zod';
import { query, one } from '../db/pool.js';
import { optionalAuth, authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { randomToken } from '../utils/crypto.js';
import { ApiError } from '../utils/http.js';

export const cartRouter = Router();

const round = (n) => Math.round((Number(n) || 0) * 100) / 100;

async function findOrCreateCart(req, res, create = false) {
  if (req.user) {
    let cart = await one('SELECT * FROM carts WHERE user_id = $1', [req.user.id]);
    if (!cart && create) {
      const { rows } = await query('INSERT INTO carts (user_id) VALUES ($1) RETURNING *', [req.user.id]);
      cart = rows[0];
    }
    return cart;
  }

  let token = req.headers['x-cart-token'] || req.cookies?.autolux_cart;
  let cart = token ? await one('SELECT * FROM carts WHERE guest_token = $1', [token]) : null;
  if (!cart && create) {
    if (!token) {
      token = randomToken(16);
      res.setHeader('x-cart-token', token);
      res.cookie('autolux_cart', token, { httpOnly: false, sameSite: 'lax', maxAge: 30 * 86_400_000 });
    }
    const { rows } = await query('INSERT INTO carts (guest_token) VALUES ($1) RETURNING *', [token]);
    cart = rows[0];
  }
  return cart;
}

export async function cartData(cartId) {
  if (!cartId) return { items: [], subtotal: 0, count: 0 };
  const { rows } = await query(
    `SELECT ci.id, ci.product_id, ci.qty, p.name, p.slug, p.price, p.stock, p.images, p.status,
            c.name AS category_name
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       LEFT JOIN product_categories c ON c.id = p.category_id
      WHERE ci.cart_id = $1 ORDER BY ci.created_at`,
    [cartId],
  );
  const items = rows.map((r) => ({
    ...r,
    unit_price: round(r.price),
    line_total: round(Number(r.price) * r.qty),
    image: Array.isArray(r.images) && r.images[0] ? r.images[0] : null,
  }));
  return {
    items,
    subtotal: round(items.reduce((s, i) => s + i.line_total, 0)),
    count: items.reduce((s, i) => s + i.qty, 0),
  };
}

async function payload(cart) {
  if (!cart) return { cart_id: null, items: [], subtotal: 0, count: 0 };
  const data = await cartData(cart.id);
  return { cart_id: cart.id, ...data };
}

cartRouter.get('/', optionalAuth, async (req, res) => {
  const cart = await findOrCreateCart(req, res, false);
  res.json({ data: await payload(cart) });
});

cartRouter.post('/items', optionalAuth, validate({
  body: z.object({ productId: z.string().uuid(), qty: z.coerce.number().int().min(1).max(20).default(1) }),
}), async (req, res) => {
  const { productId, qty } = req.body;
  const product = await one(`SELECT * FROM products WHERE id = $1 AND status = 'active'`, [productId]);
  if (!product) throw ApiError.notFound('Product not found');
  if (product.stock < qty) throw ApiError.badRequest(`Only ${product.stock} left in stock`);

  const cart = await findOrCreateCart(req, res, true);
  const existing = await one('SELECT * FROM cart_items WHERE cart_id = $1 AND product_id = $2', [cart.id, productId]);
  const nextQty = Math.min(product.stock, (existing?.qty || 0) + qty);
  if (existing) {
    await query('UPDATE cart_items SET qty = $1, unit_price = $2 WHERE id = $3', [nextQty, product.price, existing.id]);
  } else {
    await query(
      'INSERT INTO cart_items (cart_id, product_id, qty, unit_price) VALUES ($1,$2,$3,$4)',
      [cart.id, productId, nextQty, product.price],
    );
  }
  res.status(201).json({ data: { ...(await payload(cart)), token: cart.guest_token || null } });
});

cartRouter.patch('/items/:productId', optionalAuth, validate({
  body: z.object({ qty: z.coerce.number().int().min(0).max(20) }),
  params: z.object({ productId: z.string().uuid() }),
}), async (req, res) => {
  const cart = await findOrCreateCart(req, res, false);
  if (!cart) throw ApiError.notFound('Cart is empty');
  const item = await one('SELECT * FROM cart_items WHERE cart_id = $1 AND product_id = $2', [cart.id, req.p.productId]);
  if (!item) throw ApiError.notFound('Item not in cart');
  if (req.body.qty === 0) {
    await query('DELETE FROM cart_items WHERE id = $1', [item.id]);
  } else {
    const product = await one('SELECT stock FROM products WHERE id = $1', [req.p.productId]);
    if (product.stock < req.body.qty) throw ApiError.badRequest(`Only ${product.stock} left in stock`);
    await query('UPDATE cart_items SET qty = $1 WHERE id = $2', [req.body.qty, item.id]);
  }
  res.json({ data: await payload(cart) });
});

cartRouter.delete('/items/:productId', optionalAuth, validate({ params: z.object({ productId: z.string().uuid() }) }), async (req, res) => {
  const cart = await findOrCreateCart(req, res, false);
  if (cart) {
    await query('DELETE FROM cart_items WHERE cart_id = $1 AND product_id = $2', [cart.id, req.p.productId]);
  }
  res.json({ data: await payload(cart) });
});

cartRouter.delete('/', optionalAuth, async (req, res) => {
  const cart = await findOrCreateCart(req, res, false);
  if (cart) await query('DELETE FROM cart_items WHERE cart_id = $1', [cart.id]);
  res.json({ data: { cart_id: cart?.id || null, items: [], subtotal: 0, count: 0 } });
});

cartRouter.post('/merge', authenticate, async (req, res) => {
  const token = req.body?.token || req.headers['x-cart-token'];
  const userCart = await findOrCreateCart(req, res, true);
  if (!token) return res.json({ data: await payload(userCart) });

  const guestCart = await one('SELECT * FROM carts WHERE guest_token = $1', [token]);
  if (!guestCart || guestCart.id === userCart.id) return res.json({ data: await payload(userCart) });

  const { rows: items } = await query('SELECT * FROM cart_items WHERE cart_id = $1', [guestCart.id]);
  for (const item of items) {
    const existing = await one('SELECT * FROM cart_items WHERE cart_id = $1 AND product_id = $2', [userCart.id, item.product_id]);
    if (existing) {
      await query('UPDATE cart_items SET qty = qty + $1 WHERE id = $2', [item.qty, existing.id]);
    } else {
      await query('INSERT INTO cart_items (cart_id, product_id, qty, unit_price) VALUES ($1,$2,$3,$4)',
        [userCart.id, item.product_id, item.qty, item.unit_price]);
    }
  }
  await query('DELETE FROM carts WHERE id = $1', [guestCart.id]);
  res.json({ data: await payload(userCart) });
});
