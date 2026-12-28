import { query } from '../db/pool.js';

const DAY_MS = 86_400_000;

export const BUSY_STATUSES = ['confirmed', 'ready_for_pickup', 'active', 'return_inspection'];

/** A reservation blocks availability if confirmed/active, or if it is an unpaid
 *  booking created in the last 30 minutes (a temporary hold). */
export const OVERLAP_CONDITION = `vehicle_id = $1
  AND pickup_at < $4 AND return_at > $3
  AND (status = ANY($2::text[])
       OR (status IN ('requested','pending_verification','awaiting_payment')
           AND created_at > now() - interval '30 minutes'))`;

export function rentalDays(pickup, ret) {
  const ms = new Date(ret).getTime() - new Date(pickup).getTime();
  return Math.max(1, Math.ceil(ms / DAY_MS));
}

export async function findConflict(client, vehicleId, pickup, ret, excludeReservationId = null) {
  const executor = client || { query };
  const params = [vehicleId, BUSY_STATUSES, new Date(pickup).toISOString(), new Date(ret).toISOString()];
  let sql = `SELECT id, reference, pickup_at, return_at FROM reservations WHERE ${OVERLAP_CONDITION}`;
  if (excludeReservationId) {
    params.push(excludeReservationId);
    sql += ` AND id <> $5`;
  }
  sql += ' LIMIT 1';
  const { rows } = await executor.query(sql, params);
  return rows[0] || null;
}

export async function assertAvailable(client, vehicleId, pickup, ret, excludeReservationId = null) {
  // Serialise concurrent booking attempts for the same vehicle.
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [vehicleId]);
  const conflict = await findConflict(client, vehicleId, pickup, ret, excludeReservationId);
  if (conflict) {
    const err = new Error(`Those dates are already booked (${conflict.reference}). Please choose different dates.`);
    err.status = 409;
    err.code = 'VEHICLE_UNAVAILABLE';
    throw err;
  }
}

const round = (n) => Math.round((Number(n) || 0) * 100) / 100;

export function calculateRentalPrice({ vehicle, days, rentalSettings = {}, insuranceKey = null, extraKeys = [], deliveryFee = 0, discount = 0 }) {
  const daily = Number(vehicle.rental_price_daily) || 0;
  const weekly = Number(vehicle.rental_price_weekly) || daily * 7;
  const monthly = Number(vehicle.rental_price_monthly) || daily * 30;

  let ratePerDay = daily;
  let rateBasis = 'daily';
  if (days >= 28 && monthly) { ratePerDay = monthly / 30; rateBasis = 'monthly'; }
  else if (days >= 7 && weekly) { ratePerDay = weekly / 7; rateBasis = 'weekly'; }

  const base = round(ratePerDay * days);
  const extrasAvailable = rentalSettings.extras || [];
  const extras = (extraKeys || [])
    .map((key) => extrasAvailable.find((e) => e.key === key))
    .filter(Boolean)
    .map((e) => ({ key: e.key, name: e.name, perDay: Number(e.perDay) || 0, total: round((Number(e.perDay) || 0) * days) }));
  const extrasTotal = round(extras.reduce((s, e) => s + e.total, 0));

  const insuranceOptions = rentalSettings.insuranceOptions || [];
  const insurance = insuranceOptions.find((i) => i.key === insuranceKey) || null;
  const insuranceTotal = insurance ? round((Number(insurance.perDay) || 0) * days) : 0;

  const taxable = round(Math.max(0, base + extrasTotal + insuranceTotal + (Number(deliveryFee) || 0) - (Number(discount) || 0)));
  const taxRate = Number(rentalSettings.taxRate ?? 0.0825);
  const tax = round(taxable * taxRate);
  const total = round(taxable + tax);

  return {
    days,
    ratePerDay: round(ratePerDay),
    rateBasis,
    base,
    extras,
    extrasTotal,
    insurance: insurance ? { key: insurance.key, name: insurance.name, perDay: insurance.perDay } : null,
    insuranceTotal,
    deliveryFee: round(deliveryFee),
    discount: round(discount),
    taxable,
    taxRate,
    tax,
    total,
    deposit: round(rentalSettings.deposit || 0),
    currency: 'USD',
  };
}
