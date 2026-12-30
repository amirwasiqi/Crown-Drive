import { Router } from 'express';
import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';
import { query, one } from '../db/pool.js';
import { authenticate, requireStaff } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { paymentLimiter } from '../middleware/rateLimit.js';
import { ApiError } from '../utils/http.js';
import { config } from '../config/env.js';
import {
  applyPaymentSuccess, refundPayment, syncPaymentByReference, verifyStripeWebhook, paymentMode,
} from '../services/payments.js';
import { generateReceiptPdf } from '../services/pdf.js';
import { audit } from '../services/audit.js';

export const paymentsRouter = Router();

export const webhookRouter = Router();

webhookRouter.post('/stripe', async (req, res) => {
  const signature = req.headers['stripe-signature'];
  const event = verifyStripeWebhook(req.body, signature);
  const session = event.data?.object;
  if (['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type) &&
      session?.payment_status === 'paid' && session.metadata?.paymentReference) {
    const payment = await one(
      "SELECT * FROM payments WHERE reference = $1 AND provider = 'stripe' AND provider_ref = $2",
      [session.metadata.paymentReference, session.id],
    );
    if (payment && paymentMode(payment) === config.payments.mode && session.currency === 'usd' &&
        session.amount_total === Math.round(Number(payment.amount) * 100)) {
      await applyPaymentSuccess(payment.id, session.payment_intent, { webhook: event.type });
    }
  }
  res.json({ received: true });
});

paymentsRouter.get('/status/:reference', paymentLimiter, async (req, res) => {
  const payment = await one('SELECT * FROM payments WHERE reference = $1', [req.params.reference]);
  if (!payment) throw ApiError.notFound('Payment not found');
  const synced = ['pending', 'requires_action'].includes(payment.status)
    ? await syncPaymentByReference(payment.reference).catch(() => payment)
    : payment;
  res.json({
    data: {
      reference: synced.reference,
      status: synced.status,
      amount: synced.amount,
      provider: synced.provider,
      purpose: synced.purpose,
      mode: paymentMode(synced),
      related_type: synced.related_type,
      related_id: synced.related_id,
      created_at: synced.created_at,
    },
  });
});

paymentsRouter.post('/:reference/sync', paymentLimiter, async (req, res) => {
  const synced = await syncPaymentByReference(req.params.reference);
  res.json({ data: { reference: synced.reference, status: synced.status } });
});

paymentsRouter.get('/receipt/:reference.pdf', authenticate, async (req, res) => {
  const payment = await one('SELECT * FROM payments WHERE reference = $1', [req.params.reference]);
  if (!payment) throw ApiError.notFound('Payment not found');
  const staff = ['super_admin', 'admin', 'finance_manager', 'support'].includes(req.user.role_key);
  if (payment.user_id !== req.user.id && !staff) throw ApiError.forbidden();
  if (payment.status !== 'paid') throw ApiError.badRequest('A receipt is available once the payment is paid.');
  const user = await one('SELECT id, email, full_name FROM users WHERE id = $1', [payment.user_id]);
  const file = await generateReceiptPdf({ payment, user });
  res.download(file, `${payment.reference}.pdf`);
});

/* Admin: refunds ---------------------------------------------------------- */
paymentsRouter.post('/:id/refund', authenticate, requireStaff, validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({ amount: z.coerce.number().positive().optional(), reason: z.string().trim().max(300).optional() }),
}), async (req, res) => {
  if (!['super_admin', 'admin', 'finance_manager'].includes(req.user.role_key)) {
    throw ApiError.forbidden('Only finance staff can issue refunds');
  }
  const payment = await one('SELECT * FROM payments WHERE id = $1', [req.p.id]);
  if (!payment) throw ApiError.notFound('Payment not found');
  const refund = await refundPayment(payment, req.body.amount || payment.amount, req.body.reason, req.user.id);
  await audit({ actorId: req.user.id, action: 'payment.refunded', entity: 'payment', entityId: payment.id, meta: { amount: refund.amount }, ip: req.ip });
  res.status(201).json({ data: { refund } });
});
