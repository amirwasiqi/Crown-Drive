import Stripe from 'stripe';
import { config } from '../config/env.js';
import { one, query, withTransaction } from '../db/pool.js';
import { reference } from '../utils/crypto.js';
import { ApiError } from '../utils/http.js';
import { notify } from './audit.js';
import logger from '../utils/logger.js';

function stripeEnabled() {
  const { mode, stripeKey, stripePublishable } = config.payments;
  return ['test', 'live'].includes(mode) && stripeKey.startsWith(`sk_${mode}_`) &&
    (!stripePublishable || stripePublishable.startsWith(`pk_${mode}_`));
}

const stripe = stripeEnabled() ? new Stripe(config.payments.stripeKey, { apiVersion: '2024-12-18.acacia' }) : null;

const LABELS = {
  rental: 'Crown Drive rental booking',
  shop_order: 'Crown Drive shop order',
  sales_order: 'Crown Drive vehicle deposit',
  other: 'Crown Drive payment',
};

export function onlineProviders() {
  const { mode, paypalMode, paypalId, paypalSecret } = config.payments;
  if (!['test', 'live'].includes(mode)) return [];
  const providers = [];
  if (stripe && stripeEnabled()) providers.push('stripe');
  if (paypalMode === (mode === 'test' ? 'sandbox' : 'live') && paypalId && paypalSecret) providers.push('paypal');
  return providers;
}

// Validate before changing inventory, reservations or cart contents.
export function resolveProvider(provider = 'auto') {
  if (config.demoMode && config.payments.mode === 'mock') return 'mock';
  const providers = onlineProviders();
  const chosen = provider === 'auto' ? providers[0] : provider;
  if (!providers.includes(chosen)) {
    throw new ApiError(503, 'Online payments are unavailable. Please contact us to arrange your order.', 'PAYMENT_UNAVAILABLE');
  }
  return chosen;
}

async function recordIncome(client, { amount, ref, branchId = null, meta = {} }) {
  await client.query(
    `INSERT INTO financial_transactions (type, amount, reference, branch_id, meta)
     VALUES ('income', $1, $2, $3, $4)`,
    [amount, ref, branchId, JSON.stringify(meta)],
  );
}

export async function paypalAccessToken() {
  if (!onlineProviders().includes('paypal')) throw ApiError.badRequest('PayPal is unavailable for this payment mode.');
  const base = config.payments.paypalMode === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
  const auth = Buffer.from(`${config.payments.paypalId}:${config.payments.paypalSecret}`).toString('base64');
  const res = await fetch(`${base}/v1/oauth2/token`, {
    method: 'POST',
    signal: AbortSignal.timeout(12000),
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error_description || 'PayPal authentication failed');
  return { token: data.access_token, base };
}

/**
 * Creates a payment record and, in live mode, a provider checkout session.
 * In mock mode the payment is marked paid server-side (clearly labelled "mock"),
 * so the entire purchase/booking flow is testable without credentials.
 */
export async function createPayment({ userId, email, amount, purpose = 'other', relatedType = null, relatedId = null, provider = 'auto', branchId = null, reqIp = null }) {
  const value = Math.round(Number(amount) * 100) / 100;
  if (!(value > 0)) throw ApiError.badRequest('Invalid payment amount');

  const chosen = resolveProvider(provider);

  if (chosen === 'mock') {
    const ref = reference('ALP');
    const { rows } = await query(
      `INSERT INTO payments (reference,user_id,provider,provider_ref,amount,status,purpose,related_type,related_id,meta)
       VALUES ($1,$2,'mock',$3,$4,'pending',$5,$6,$7,$8) RETURNING *`,
      [ref, userId, `mock_${ref}`, value, purpose, relatedType, relatedId, JSON.stringify({ mode: 'mock', ip: reqIp })],
    );
    const payment = await applyPaymentSuccess(rows[0].id, `mock_${ref}`, { mode: 'mock', ip: reqIp });
    return { payment, paid: true, provider: 'mock' };
  }

  if (chosen === 'stripe') {
    if (!stripe) throw new ApiError(503, 'Stripe is not configured. Add STRIPE_SECRET_KEY.', 'STRIPE_NOT_CONFIGURED');
    const ref = reference('ALP');
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: config.payments.mode === 'live' ? email || undefined : undefined,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: 'usd',
          unit_amount: Math.round(value * 100),
          product_data: { name: LABELS[purpose] || LABELS.other },
        },
      }],
      success_url: `${config.frontendUrl}/payment/success?ref=${ref}`,
      cancel_url: `${config.frontendUrl}/payment/cancelled?ref=${ref}`,
      metadata: { paymentReference: ref, purpose, relatedId: relatedId || '' },
    });
    const { rows } = await query(
      `INSERT INTO payments (reference,user_id,provider,provider_ref,amount,status,purpose,related_type,related_id,meta)
       VALUES ($1,$2,'stripe',$3,$4,'pending',$5,$6,$7,$8) RETURNING *`,
      [ref, userId, session.id, value, purpose, relatedType, relatedId, JSON.stringify({ checkoutUrl: session.url, mode: config.payments.mode })],
    );
    return { payment: rows[0], paid: false, provider: 'stripe', checkoutUrl: session.url };
  }

  if (chosen === 'paypal') {
    if (!config.payments.paypalId || !config.payments.paypalSecret) {
      throw new ApiError(503, 'PayPal is not configured. Add PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET.', 'PAYPAL_NOT_CONFIGURED');
    }
    const ref = reference('ALP');
    const { token, base } = await paypalAccessToken();
    const res = await fetch(`${base}/v2/checkout/orders`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [{
          reference_id: ref,
          description: LABELS[purpose] || LABELS.other,
          amount: { currency_code: 'USD', value: value.toFixed(2) },
        }],
        application_context: {
          return_url: `${config.frontendUrl}/payment/success?ref=${ref}`,
          cancel_url: `${config.frontendUrl}/payment/cancelled?ref=${ref}`,
        },
      }),
    });
    const order = await res.json();
    if (!res.ok) throw new ApiError(502, order?.message || 'PayPal order creation failed', 'PAYPAL_ERROR');
    const approval = (order.links || []).find((l) => l.rel === 'approve')?.href;
    const { rows } = await query(
      `INSERT INTO payments (reference,user_id,provider,provider_ref,amount,status,purpose,related_type,related_id,meta)
       VALUES ($1,$2,'paypal',$3,$4,'pending',$5,$6,$7,$8) RETURNING *`,
      [ref, userId, order.id, value, purpose, relatedType, relatedId, JSON.stringify({ approvalUrl: approval, mode: config.payments.mode })],
    );
    return { payment: rows[0], paid: false, provider: 'paypal', approvalUrl: approval };
  }

  throw ApiError.badRequest('Unsupported payment provider');
}

/** Applies a verified successful payment exactly once (idempotent). */
export async function applyPaymentSuccess(paymentId, providerRef = null, meta = {}) {
  return withTransaction(async (client) => {
    const { rows } = await client.query('SELECT * FROM payments WHERE id = $1 FOR UPDATE', [paymentId]);
    const payment = rows[0];
    if (!payment) throw ApiError.notFound('Payment not found');
    if (!['pending', 'requires_action', 'processing'].includes(payment.status)) return payment;

    await client.query(
      `UPDATE payments SET status = 'paid', provider_ref = COALESCE($2, provider_ref),
              meta = meta || $3, updated_at = now() WHERE id = $1`,
      [payment.id, providerRef, JSON.stringify(meta)],
    );

    if (payment.purpose === 'rental' && payment.related_id) {
      const { rows: rrows } = await client.query('SELECT * FROM reservations WHERE id = $1 FOR UPDATE', [payment.related_id]);
      const res = rrows[0];
      if (res) {
        const paid = Math.round((Number(res.amount_paid) + Number(payment.amount)) * 100) / 100;
        const balance = Math.max(0, Math.round((Number(res.total) - paid) * 100) / 100);
        await client.query(
          `UPDATE reservations SET amount_paid = $1, balance_due = $2,
                  status = CASE WHEN status IN ('awaiting_payment','requested') THEN 'confirmed' ELSE status END,
                  updated_at = now() WHERE id = $3`,
          [paid, balance, res.id],
        );
        await client.query(
          `INSERT INTO notifications (user_id,type,title,body) VALUES ($1,'payment','Payment received',$2)`,
          [res.user_id, `We received your payment of $${Number(payment.amount).toFixed(2)} for ${res.reference}.`],
        );
      }
    }

    if (payment.purpose === 'shop_order' && payment.related_id) {
      const { rows: orows } = await client.query('SELECT * FROM product_orders WHERE id = $1 FOR UPDATE', [payment.related_id]);
      if (orows[0]) {
        await client.query(
          `UPDATE product_orders SET payment_status = 'paid',
                  status = CASE WHEN status = 'pending' THEN 'processing' ELSE status END,
                  updated_at = now() WHERE id = $1`,
          [payment.related_id],
        );
        await client.query(
          `INSERT INTO notifications (user_id,type,title,body) VALUES ($1,'order','Order confirmed',$2)`,
          [orows[0].user_id, `Your order ${orows[0].reference} is confirmed and being prepared.`],
        );
      }
    }

    if (payment.purpose === 'sales_order' && payment.related_id) {
      const { rows: srows } = await client.query('SELECT * FROM sales_orders WHERE id = $1 FOR UPDATE', [payment.related_id]);
      const so = srows[0];
      if (so) {
        const isFull = Number(payment.amount) >= Number(so.amount) - 0.01;
        await client.query(
          `UPDATE sales_orders SET payment_status = $1, status = $2, updated_at = now() WHERE id = $3`,
          [isFull ? 'paid' : 'deposit', isFull ? 'paid' : 'deposit_paid', so.id],
        );
        await client.query(
          `INSERT INTO notifications (user_id,type,title,body) VALUES ($1,'sales','Vehicle deposit received',$2)`,
          [so.user_id, `We received your payment for ${so.reference}. Our sales team will contact you.`],
        );
      }
    }

    await recordIncome(client, {
      amount: payment.amount,
      ref: payment.reference,
      meta: { purpose: payment.purpose, provider: payment.provider, providerRef },
    });

    const { rows: updated } = await client.query('SELECT * FROM payments WHERE id = $1', [payment.id]);
    return updated[0];
  });
}

export function paymentMode(payment) {
  if (payment.provider === 'mock') return 'mock';
  // Existing provider records predate sandbox support.
  return payment.meta?.mode || 'live';
}

export async function syncPaymentByReference(ref) {
  const payment = await one('SELECT * FROM payments WHERE reference = $1', [ref]);
  if (!payment) throw ApiError.notFound('Payment not found');
  if (!['pending', 'requires_action', 'processing'].includes(payment.status)) return payment;
  if (paymentMode(payment) !== config.payments.mode || !onlineProviders().includes(payment.provider)) return payment;

  if (payment.provider === 'stripe' && stripe && payment.provider_ref) {
    const session = await stripe.checkout.sessions.retrieve(payment.provider_ref);
    if (session.payment_status === 'paid' && session.livemode === (config.payments.mode === 'live') &&
        session.amount_total === Math.round(Number(payment.amount) * 100) && session.currency === 'usd') {
      return applyPaymentSuccess(payment.id, session.payment_intent, { synced: true });
    }
  }

  if (payment.provider === 'paypal' && config.payments.paypalId) {
    const { token, base } = await paypalAccessToken();
    const capture = await fetch(`${base}/v2/checkout/orders/${payment.provider_ref}/capture`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    });
    const body = await capture.json();
    if (capture.ok && body.status === 'COMPLETED') {
      return applyPaymentSuccess(payment.id, body.id, { captured: true });
    }
    logger.warn('PayPal capture not completed', { ref, status: body?.status });
  }

  return payment;
}

export async function refundPayment(payment, amount, reason, actorId) {
  const value = Math.round((Number(amount) || Number(payment.amount)) * 100) / 100;
  if (value <= 0 || value > Number(payment.amount)) throw ApiError.badRequest('Invalid refund amount');
  if (payment.status !== 'paid' && payment.status !== 'partially_refunded') {
    throw ApiError.badRequest('Only paid payments can be refunded');
  }

  let providerRef = null;
  if (['stripe', 'paypal'].includes(payment.provider) &&
      (paymentMode(payment) !== config.payments.mode || !onlineProviders().includes(payment.provider))) {
    throw ApiError.badRequest('Refunds require the original payment provider and mode.');
  }
  if (payment.provider === 'stripe') {
    const refund = await stripe.refunds.create({
      payment_intent: payment.provider_ref,
      amount: Math.round(value * 100),
    });
    providerRef = refund.id;
  }
  if (payment.provider === 'paypal') {
    throw new ApiError(501, 'PayPal refunds must be issued from the PayPal dashboard in this build.', 'PAYPAL_REFUND_MANUAL');
  }

  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO refunds (payment_id, amount, reason, status, provider_ref, requested_by)
       VALUES ($1,$2,$3,'succeeded',$4,$5) RETURNING *`,
      [payment.id, value, reason || 'Refund issued', providerRef, actorId || null],
    );
    const fully = value >= Number(payment.amount) - 0.01;
    await client.query(
      `UPDATE payments SET status = $1, updated_at = now() WHERE id = $2`,
      [fully ? 'refunded' : 'partially_refunded', payment.id],
    );
    await client.query(
      `INSERT INTO financial_transactions (type, amount, reference, meta)
       VALUES ('refund', $1, $2, $3)`,
      [value, payment.reference, JSON.stringify({ reason, paymentId: payment.id })],
    );
    if (payment.related_type === 'reservation' && payment.related_id) {
      await client.query(
        `UPDATE reservations SET amount_paid = GREATEST(0, amount_paid - $1),
                balance_due = total - GREATEST(0, amount_paid - $1), updated_at = now() WHERE id = $2`,
        [value, payment.related_id],
      );
    }
    return rows[0];
  });
}

export function verifyStripeWebhook(rawBody, signature) {
  if (!stripe || !config.payments.stripeWebhookSecret) {
    throw new ApiError(503, 'Stripe webhook is not configured', 'STRIPE_WEBHOOK_UNCONFIGURED');
  }
  try {
    const event = stripe.webhooks.constructEvent(rawBody, signature, config.payments.stripeWebhookSecret);
    if (event.livemode !== (config.payments.mode === 'live')) throw new Error('Wrong payment mode');
    return event;
  } catch {
    throw ApiError.badRequest('Invalid Stripe signature or payment mode.');
  }
}

export { stripe };
