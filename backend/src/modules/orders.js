import { Router } from 'express';
import { z } from 'zod';
import { query, one, withTransaction } from '../db/pool.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { reference } from '../utils/crypto.js';
import { ApiError } from '../utils/http.js';
import { resolveProvider, createPayment, refundPayment } from '../services/payments.js';
import { getSettings } from '../services/settings.js';
import { audit, notify } from '../services/audit.js';

export const ordersRouter = Router();

const round = (n) => Math.round((Number(n) || 0) * 100) / 100;

const addressSchema = z.object({
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional().or(z.literal('')),
  city: z.string().trim().min(2).max(120),
  state: z.string().trim().min(2).max(80),
  zip: z.string().trim().min(3).max(20),
  country: z.string().trim().max(80).optional(),
});

const checkoutSchema = z.object({
  deliveryType: z.enum(['shipping', 'pickup']).default('shipping'),
  shippingAddress: addressSchema.optional(),
  branchId: z.string().uuid().optional(),
  couponCode: z.string().trim().max(40).optional().or(z.literal('')),
  provider: z.enum(['auto', 'stripe', 'paypal', 'mock']).optional().default('auto'),
  notes: z.string().trim().max(500).optional(),
});

async function couponDiscount(code, subtotal) {
  if (!code) return { coupon: null, discount: 0 };
  const coupon = await one('SELECT * FROM coupons WHERE upper(code) = upper($1) AND active = true', [code]);
  if (!coupon) throw ApiError.badRequest('That coupon code is not valid');
  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) throw ApiError.badRequest('That coupon has expired');
  if (subtotal < Number(coupon.min_subtotal)) {
    throw ApiError.badRequest(`This coupon requires a minimum order of $${Number(coupon.min_subtotal).toFixed(2)}`);
  }
  if (coupon.usage_limit && coupon.used_count >= coupon.usage_limit) throw ApiError.badRequest('That coupon has reached its usage limit');
  const raw = coupon.type === 'percent' ? (subtotal * Number(coupon.value)) / 100 : Number(coupon.value);
  return { coupon, discount: round(Math.min(raw, subtotal)) };
}

ordersRouter.post('/', authenticate, validate({ body: checkoutSchema }), async (req, res) => {
  const b = req.body;
  resolveProvider(b.provider);
  if (b.deliveryType === 'shipping' && !b.shippingAddress) throw ApiError.badRequest('A shipping address is required');
  if (b.deliveryType === 'pickup' && !b.branchId) throw ApiError.badRequest('Choose a pickup branch');

  const settings = await getSettings();
  const shop = settings.shop || { freeShippingThreshold: 150, standardShipping: 12, taxRate: 0.0825 };

  const order = await withTransaction(async (client) => {
    const { rows: cartRows } = await client.query('SELECT * FROM carts WHERE user_id = $1', [req.user.id]);
    const cart = cartRows[0];
    if (!cart) throw ApiError.badRequest('Your cart is empty');

    const { rows: items } = await client.query(
      `SELECT ci.product_id, ci.qty, p.name, p.price, p.stock, p.status
         FROM cart_items ci JOIN products p ON p.id = ci.product_id
        WHERE ci.cart_id = $1 FOR UPDATE OF p`,
      [cart.id],
    );
    if (!items.length) throw ApiError.badRequest('Your cart is empty');
    for (const item of items) {
      if (item.status !== 'active') throw ApiError.badRequest(`${item.name} is no longer available`);
      if (item.qty > item.stock) throw ApiError.badRequest(`Only ${item.stock} of ${item.name} left in stock`);
    }

    const subtotal = round(items.reduce((s, i) => s + Number(i.price) * i.qty, 0));
    const { coupon, discount } = await couponDiscount(b.couponCode, subtotal);
    const shippingFee = b.deliveryType === 'pickup' || subtotal >= Number(shop.freeShippingThreshold || 150)
      ? 0
      : round(shop.standardShipping ?? 12);
    const tax = round((subtotal - discount) * Number(shop.taxRate ?? 0.0825));
    const total = round(subtotal - discount + shippingFee + tax);

    const ref = reference('ALX-O');
    const { rows: orderRows } = await client.query(
      `INSERT INTO product_orders
        (reference,user_id,subtotal,discount,shipping_fee,tax,total,status,payment_status,delivery_type,shipping_address,branch_id,coupon_code)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'pending','unpaid',$8,$9,$10,$11) RETURNING *`,
      [ref, req.user.id, subtotal, discount, shippingFee, tax, total, b.deliveryType,
        b.shippingAddress ? JSON.stringify(b.shippingAddress) : null, b.branchId || null, coupon?.code || null],
    );

    for (const item of items) {
      await client.query(
        `INSERT INTO order_items (order_id,product_id,name,unit_price,qty,total) VALUES ($1,$2,$3,$4,$5,$6)`,
        [orderRows[0].id, item.product_id, item.name, item.price, item.qty, round(Number(item.price) * item.qty)],
      );
      await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [item.qty, item.product_id]);
    }

    if (coupon) await client.query('UPDATE coupons SET used_count = used_count + 1 WHERE id = $1', [coupon.id]);
    await client.query('DELETE FROM cart_items WHERE cart_id = $1', [cart.id]);
    return orderRows[0];
  });

  const payment = await createPayment({
    userId: req.user.id,
    email: req.user.email,
    amount: order.total,
    purpose: 'shop_order',
    relatedType: 'product_order',
    relatedId: order.id,
    provider: b.provider,
    reqIp: req.ip,
  });

  await notify(req.user.id, 'order', 'Order placed', `Your order ${order.reference} has been placed successfully.`);
  await audit({ actorId: req.user.id, action: 'order.created', entity: 'product_order', entityId: order.id, meta: { reference: order.reference, payment: payment.provider }, ip: req.ip });

  const fresh = await one('SELECT * FROM product_orders WHERE id = $1', [order.id]);
  res.status(201).json({ data: { order: fresh, payment: payment.payment, checkoutUrl: payment.checkoutUrl || payment.approvalUrl || null } });
});

ordersRouter.get('/', authenticate, async (req, res) => {
  const { rows } = await query(
    `SELECT o.*, (SELECT count(*)::int FROM order_items oi WHERE oi.order_id = o.id) AS item_count
       FROM product_orders o WHERE o.user_id = $1 ORDER BY o.created_at DESC`,
    [req.user.id],
  );
  res.json({ data: rows });
});

ordersRouter.get('/:reference', authenticate, async (req, res) => {
  const order = await one('SELECT * FROM product_orders WHERE reference = $1', [req.params.reference]);
  if (!order) throw ApiError.notFound('Order not found');
  const staff = ['super_admin', 'admin', 'sales_manager', 'finance_manager', 'support', 'branch_manager', 'employee'].includes(req.user.role_key);
  if (order.user_id !== req.user.id && !staff) throw ApiError.forbidden();
  const { rows: items } = await query('SELECT * FROM order_items WHERE order_id = $1', [order.id]);
  const { rows: payments } = await query('SELECT * FROM payments WHERE related_type = $1 AND related_id = $2 ORDER BY created_at DESC', ['product_order', order.id]);
  res.json({ data: { order, items, payments } });
});

ordersRouter.post('/:id/cancel', authenticate, validate({ params: z.object({ id: z.string().uuid() }) }), async (req, res) => {
  const order = await one('SELECT * FROM product_orders WHERE id = $1', [req.p.id]);
  if (!order) throw ApiError.notFound('Order not found');
  const staff = ['super_admin', 'admin', 'sales_manager', 'support'].includes(req.user.role_key);
  if (order.user_id !== req.user.id && !staff) throw ApiError.forbidden();
  if (['shipped', 'completed', 'ready_for_pickup', 'cancelled', 'refunded'].includes(order.status)) {
    throw ApiError.badRequest('This order can no longer be cancelled online. Contact support.');
  }

  await withTransaction(async (client) => {
    const { rows: items } = await client.query('SELECT * FROM order_items WHERE order_id = $1', [order.id]);
    for (const item of items) {
      if (item.product_id) {
        await client.query('UPDATE products SET stock = stock + $1 WHERE id = $2', [item.qty, item.product_id]);
      }
    }
    await client.query(
      `UPDATE product_orders SET status = 'cancelled', payment_status = CASE WHEN payment_status = 'paid' THEN 'refunded' ELSE payment_status END,
              updated_at = now() WHERE id = $1`,
      [order.id],
    );
  });

  const payment = await one(
    `SELECT * FROM payments WHERE related_type = 'product_order' AND related_id = $1 AND status = 'paid' ORDER BY created_at DESC LIMIT 1`,
    [order.id],
  );
  if (payment) {
    try {
      await refundPayment(payment, payment.amount, 'Order cancelled by customer', req.user.id);
    } catch (err) {
      await audit({ actorId: req.user.id, action: 'order.refund_failed', entity: 'product_order', entityId: order.id, meta: { error: err.message }, ip: req.ip });
    }
  }

  await notify(order.user_id, 'order', 'Order cancelled', `Order ${order.reference} was cancelled. Any eligible refund is being processed.`);
  await audit({ actorId: req.user.id, action: 'order.cancelled', entity: 'product_order', entityId: order.id, ip: req.ip });
  const fresh = await one('SELECT * FROM product_orders WHERE id = $1', [order.id]);
  res.json({ data: { order: fresh } });
});
