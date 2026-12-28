import { Router } from 'express';
import { z } from 'zod';
import fs from 'node:fs';
import { query, one, withTransaction } from '../db/pool.js';
import { authenticate, requireStaff } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { reference } from '../utils/crypto.js';
import { ApiError } from '../utils/http.js';
import { getSettings } from '../services/settings.js';
import { validateCoupon } from '../services/coupons.js';
import { calculateRentalPrice, rentalDays, assertAvailable, findConflict } from '../services/rental.js';
import { resolveProvider, createPayment, refundPayment } from '../services/payments.js';
import { audit, notify } from '../services/audit.js';
import { generateContractPdf } from '../services/pdf.js';

export const rentalsRouter = Router();

const round = (n) => Math.round((Number(n) || 0) * 100) / 100;

const driverSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180).optional().or(z.literal('')),
  phone: z.string().trim().min(5).max(40),
  dateOfBirth: z.string().trim().min(4).max(20),
  address: z.string().trim().max(300).optional().or(z.literal('')),
  licenseNumber: z.string().trim().min(3).max(60),
  licenseRegion: z.string().trim().min(2).max(80),
  licenseExpiresAt: z.string().trim().min(4).max(20),
  additionalDrivers: z.array(z.object({
    fullName: z.string().trim().min(2).max(120),
    licenseNumber: z.string().trim().max(60).optional(),
  })).max(3).optional(),
});

const createSchema = z.object({
  vehicleId: z.string().uuid(),
  pickupAt: z.string().min(10),
  returnAt: z.string().min(10),
  pickupBranchId: z.string().uuid(),
  returnBranchId: z.string().uuid().optional(),
  deliveryType: z.enum(['branch', 'delivery']).default('branch'),
  deliveryAddress: z.object({
    line1: z.string().trim().min(3).max(200),
    city: z.string().trim().min(2).max(120),
    state: z.string().trim().min(2).max(80),
    zip: z.string().trim().min(3).max(20),
  }).optional(),
  insuranceKey: z.string().max(40).optional().or(z.literal('')),
  extras: z.array(z.string().max(40)).max(8).optional().default([]),
  couponCode: z.string().trim().max(40).optional().or(z.literal('')),
  provider: z.enum(['auto', 'stripe', 'paypal', 'mock']).optional().default('auto'),
  acceptedTerms: z.literal(true, { errorMap: () => ({ message: 'You must accept the rental terms' }) }),
  driver: driverSchema,
  notes: z.string().trim().max(1000).optional(),
});

function parseDates(pickupAt, returnAt) {
  const pickup = new Date(pickupAt);
  const ret = new Date(returnAt);
  if (Number.isNaN(pickup.getTime()) || Number.isNaN(ret.getTime())) throw ApiError.badRequest('Invalid dates');
  if (ret <= pickup) throw ApiError.badRequest('The return date must be after the pickup date');
  if (pickup.getTime() < Date.now() - 86_400_000) throw ApiError.badRequest('Pickup date cannot be in the past');
  if (pickup.getTime() > Date.now() + 365 * 86_400_000) throw ApiError.badRequest('Pickup date is too far in the future');
  return { pickup, ret };
}

async function loadReservation(id, user) {
  const res = await one(
    `SELECT r.*, v.make, v.model, v.year, v.main_image, v.images, v.slug AS vehicle_slug,
            pb.name AS pickup_branch_name, rb.name AS return_branch_name
       FROM reservations r
       JOIN vehicles v ON v.id = r.vehicle_id
       LEFT JOIN branches pb ON pb.id = r.pickup_branch_id
       LEFT JOIN branches rb ON rb.id = r.return_branch_id
      WHERE r.id = $1`,
    [id],
  );
  if (!res) throw ApiError.notFound('Reservation not found');
  const staff = ['super_admin', 'admin', 'branch_manager', 'rental_manager', 'finance_manager', 'support'].includes(user.role_key);
  if (res.user_id !== user.id && !staff) throw ApiError.forbidden();
  return res;
}

rentalsRouter.post('/', authenticate, validate({ body: createSchema }), async (req, res) => {
  const b = req.body;
  resolveProvider(b.provider);
  const { pickup, ret } = parseDates(b.pickupAt, b.returnAt);
  const days = rentalDays(pickup, ret);
  const settings = await getSettings();
  const rentalSettings = { ...(settings.rental || {}), taxRate: settings.taxes?.rate ?? 0.0825 };

  const booking = await withTransaction(async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [b.vehicleId]);
    const { rows: vrows } = await client.query('SELECT * FROM vehicles WHERE id = $1 FOR UPDATE', [b.vehicleId]);
    const vehicle = vrows[0];
    if (!vehicle) throw ApiError.notFound('Vehicle not found');
    if (!vehicle.available_for_rent) throw ApiError.badRequest('This vehicle is not available for rent');
    if (['archived', 'sold', 'maintenance', 'unavailable'].includes(vehicle.status)) {
      throw ApiError.badRequest('This vehicle is currently unavailable');
    }

    const branch = await one('SELECT * FROM branches WHERE id = $1', [b.pickupBranchId]);
    if (!branch) throw ApiError.badRequest('Pickup branch not found');

    const conflict = await findConflict(client, b.vehicleId, pickup, ret);
    if (conflict) throw ApiError.conflict(`Those dates are already booked. Please choose different dates.`);

    let deliveryFee = 0;
    if (b.deliveryType === 'delivery') {
      if (!b.deliveryAddress) throw ApiError.badRequest('A delivery address is required');
      if (branch.delivery_options && branch.delivery_options.enabled === false) {
        throw ApiError.badRequest('Delivery is not available at this branch');
      }
      deliveryFee = Number(branch.delivery_options?.fee ?? 0);
    }

    const preliminary = calculateRentalPrice({
      vehicle, days, rentalSettings, insuranceKey: b.insuranceKey, extraKeys: b.extras, deliveryFee,
    });
    const { coupon, discount } = await validateCoupon(b.couponCode, preliminary.base);
    const pricing = calculateRentalPrice({
      vehicle, days, rentalSettings, insuranceKey: b.insuranceKey, extraKeys: b.extras, deliveryFee, discount,
    });

    const status = b.driver?.licenseNumber ? 'awaiting_payment' : 'pending_verification';
    const ref = reference('ALX-R');
    const { rows } = await client.query(
      `INSERT INTO reservations
        (reference,user_id,vehicle_id,pickup_branch_id,return_branch_id,pickup_at,return_at,days,status,pricing,
         subtotal,extras_total,insurance_total,delivery_fee,discount,tax,total,deposit,balance_due,
         delivery_type,delivery_address,driver,notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)
       RETURNING *`,
      [ref, req.user.id, b.vehicleId, b.pickupBranchId, b.returnBranchId || b.pickupBranchId,
        pickup.toISOString(), ret.toISOString(), days, status,
        JSON.stringify({ ...pricing, coupon: coupon?.code || null, acceptedTermsVersion: settings.termsVersion || 'v1', acceptedAt: new Date().toISOString() }),
        pricing.base, pricing.extrasTotal, pricing.insuranceTotal, pricing.deliveryFee, pricing.discount,
        pricing.tax, pricing.total, pricing.deposit, pricing.total, b.deliveryType,
        b.deliveryAddress ? JSON.stringify(b.deliveryAddress) : null, JSON.stringify(b.driver), b.notes || null],
    );

    const reservation = rows[0];
    await client.query(
      `INSERT INTO rental_contracts (reservation_id, number, terms_version, accepted_at, status)
       VALUES ($1,$2,$3,now(),'signed')`,
      [reservation.id, reference('ALX-C'), settings.termsVersion || 'v1'],
    );
    return reservation;
  });

  const payment = await createPayment({
    userId: req.user.id,
    email: req.user.email,
    amount: booking.total,
    purpose: 'rental',
    relatedType: 'reservation',
    relatedId: booking.id,
    provider: b.provider,
    branchId: booking.pickup_branch_id,
    reqIp: req.ip,
  });

  await notify(req.user.id, 'reservation', 'Reservation created', `Your booking ${booking.reference} has been created.`);
  await audit({ actorId: req.user.id, action: 'reservation.created', entity: 'reservation', entityId: booking.id, meta: { reference: booking.reference, total: booking.total }, ip: req.ip });

  const fresh = await one('SELECT * FROM reservations WHERE id = $1', [booking.id]);
  res.status(201).json({
    data: {
      reservation: fresh,
      payment: payment.payment,
      checkoutUrl: payment.checkoutUrl || payment.approvalUrl || null,
    },
  });
});

rentalsRouter.get('/', authenticate, async (req, res) => {
  const status = req.query.status ? String(req.query.status) : null;
  const params = [req.user.id];
  let clause = 'r.user_id = $1';
  if (status) { params.push(status); clause += ' AND r.status = $2'; }
  const { rows } = await query(
    `SELECT r.*, v.make, v.model, v.year, v.main_image, v.slug AS vehicle_slug
       FROM reservations r JOIN vehicles v ON v.id = r.vehicle_id
      WHERE ${clause} ORDER BY r.created_at DESC`,
    params,
  );
  res.json({ data: rows });
});

rentalsRouter.post('/:id/cancel', authenticate, validate({ params: z.object({ id: z.string().uuid() }) }), async (req, res) => {
  const reservation = await loadReservation(req.p.id, req.user);
  if (['completed', 'cancelled', 'active', 'return_inspection'].includes(reservation.status)) {
    throw ApiError.badRequest('This reservation can no longer be cancelled online. Please contact support.');
  }
  await query(
    `UPDATE reservations SET status = 'cancelled', cancellation_reason = COALESCE($1, cancellation_reason), updated_at = now() WHERE id = $2`,
    [req.body?.reason || 'Cancelled by customer', reservation.id],
  );

  const { rows: payments } = await query(
    `SELECT * FROM payments WHERE related_type = 'reservation' AND related_id = $1 AND status = 'paid'`,
    [reservation.id],
  );
  for (const payment of payments) {
    try {
      await refundPayment(payment, payment.amount, 'Reservation cancelled', req.user.id);
    } catch (err) {
      await audit({ actorId: req.user.id, action: 'reservation.refund_failed', entity: 'reservation', entityId: reservation.id, meta: { error: err.message }, ip: req.ip });
    }
  }

  await notify(reservation.user_id, 'reservation', 'Reservation cancelled', `Reservation ${reservation.reference} has been cancelled.`);
  await audit({ actorId: req.user.id, action: 'reservation.cancelled', entity: 'reservation', entityId: reservation.id, ip: req.ip });
  res.json({ data: { reservation: await one('SELECT * FROM reservations WHERE id = $1', [reservation.id]) } });
});

rentalsRouter.post('/:id/extend', authenticate, validate({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({ returnAt: z.string().min(10), provider: z.enum(['auto', 'stripe', 'paypal', 'mock']).optional().default('auto') }),
}), async (req, res) => {
  const reservation = await loadReservation(req.p.id, req.user);
  if (!['confirmed', 'ready_for_pickup', 'active', 'awaiting_payment'].includes(reservation.status)) {
    throw ApiError.badRequest('This reservation cannot be extended');
  }
  const newReturn = new Date(req.body.returnAt);
  if (Number.isNaN(newReturn.getTime()) || newReturn <= new Date(reservation.return_at)) {
    throw ApiError.badRequest('The new return date must be later than the current return date');
  }

  const settings = await getSettings();
  const rentalSettings = { ...(settings.rental || {}), taxRate: settings.taxes?.rate ?? 0.0825 };
  const days = rentalDays(reservation.pickup_at, newReturn);
  const vehicle = await one('SELECT * FROM vehicles WHERE id = $1', [reservation.vehicle_id]);

  const conflict = await findConflict(null, reservation.vehicle_id, reservation.pickup_at, newReturn, reservation.id);
  if (conflict) throw ApiError.conflict('The vehicle is already booked for the extended dates.');

  const pricing = calculateRentalPrice({
    vehicle,
    days,
    rentalSettings,
    insuranceKey: reservation.pricing?.insurance?.key,
    extraKeys: (reservation.pricing?.extras || []).map((e) => e.key),
    deliveryFee: Number(reservation.delivery_fee),
    discount: Number(reservation.discount),
  });
  const difference = round(pricing.total - Number(reservation.total));
  if (difference > 0) resolveProvider(req.body.provider);

  await query(
    `UPDATE reservations SET return_at = $1, days = $2, pricing = $3, subtotal = $4, extras_total = $5,
            insurance_total = $6, tax = $7, total = $8, balance_due = GREATEST(0, $8 - amount_paid), updated_at = now()
      WHERE id = $9`,
    [newReturn.toISOString(), days, JSON.stringify(pricing), pricing.base, pricing.extrasTotal,
      pricing.insuranceTotal, pricing.tax, pricing.total, reservation.id],
  );

  let payment = null;
  if (difference > 0) {
    payment = await createPayment({
      userId: req.user.id,
      email: req.user.email,
      amount: difference,
      purpose: 'rental',
      relatedType: 'reservation',
      relatedId: reservation.id,
      provider: req.body.provider,
      reqIp: req.ip,
    });
  }

  await notify(req.user.id, 'reservation', 'Rental extended', `Reservation ${reservation.reference} now returns ${newReturn.toDateString()}.`);
  await audit({ actorId: req.user.id, action: 'reservation.extended', entity: 'reservation', entityId: reservation.id, meta: { days, difference }, ip: req.ip });

  res.json({
    data: {
      reservation: await one('SELECT * FROM reservations WHERE id = $1', [reservation.id]),
      payment: payment?.payment || null,
      checkoutUrl: payment?.checkoutUrl || payment?.approvalUrl || null,
      difference,
    },
  });
});

rentalsRouter.get('/:id/contract.pdf', authenticate, validate({ params: z.object({ id: z.string().uuid() }) }), async (req, res) => {
  const reservation = await loadReservation(req.p.id, req.user);
  const vehicle = await one('SELECT * FROM vehicles WHERE id = $1', [reservation.vehicle_id]);
  const branch = reservation.pickup_branch_id ? await one('SELECT * FROM branches WHERE id = $1', [reservation.pickup_branch_id]) : null;
  const file = await generateContractPdf({ reservation, vehicle, branch, user: req.user });
  res.download(file, `${reservation.reference}.pdf`);
});

rentalsRouter.get('/:reference', authenticate, async (req, res) => {
  const reservation = await one(
    `SELECT r.*, v.make, v.model, v.year, v.main_image, v.images, v.slug AS vehicle_slug,
            pb.name AS pickup_branch_name, pb.address AS pickup_branch_address,
            rb.name AS return_branch_name
       FROM reservations r JOIN vehicles v ON v.id = r.vehicle_id
       LEFT JOIN branches pb ON pb.id = r.pickup_branch_id
       LEFT JOIN branches rb ON rb.id = r.return_branch_id
      WHERE r.reference = $1`,
    [req.params.reference],
  );
  if (!reservation) throw ApiError.notFound('Reservation not found');
  const staff = ['super_admin', 'admin', 'branch_manager', 'rental_manager', 'finance_manager', 'support'].includes(req.user.role_key);
  if (reservation.user_id !== req.user.id && !staff) throw ApiError.forbidden();
  const { rows: payments } = await query(
    `SELECT * FROM payments WHERE related_type = 'reservation' AND related_id = $1 ORDER BY created_at DESC`,
    [reservation.id],
  );
  const { rows: contracts } = await query('SELECT * FROM rental_contracts WHERE reservation_id = $1', [reservation.id]);
  const { rows: inspections } = await query('SELECT * FROM rental_inspections WHERE reservation_id = $1 ORDER BY created_at', [reservation.id]);
  res.json({ data: { reservation, payments, contracts, inspections } });
});
