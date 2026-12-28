import { one } from '../db/pool.js';
import { ApiError } from '../utils/http.js';

const round = (n) => Math.round((Number(n) || 0) * 100) / 100;

export async function validateCoupon(code, subtotal) {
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
