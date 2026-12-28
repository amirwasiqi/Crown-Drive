import { describe, expect, it } from 'vitest';
import { calculateRentalPrice, rentalDays } from '../src/services/rental.js';

describe('rentalDays', () => {
  it('rounds partial days up', () => {
    expect(rentalDays('2026-01-01T10:00:00Z', '2026-01-01T18:00:00Z')).toBe(1);
    expect(rentalDays('2026-01-01T10:00:00Z', '2026-01-02T12:00:00Z')).toBe(2);
    expect(rentalDays('2026-01-01T10:00:00Z', '2026-01-08T10:00:00Z')).toBe(7);
  });

  it('never returns less than one day', () => {
    expect(rentalDays('2026-01-01T10:00:00Z', '2026-01-01T10:00:00Z')).toBe(1);
    expect(rentalDays('2026-01-02T10:00:00Z', '2026-01-01T10:00:00Z')).toBe(1);
  });
});

const vehicle = {
  rental_price_daily: 100,
  rental_price_weekly: 600,
  rental_price_monthly: 2000,
};

const settings = {
  taxRate: 0.1,
  deposit: 500,
  extras: [
    { key: 'gps', name: 'GPS', perDay: 5 },
    { key: 'child_seat', name: 'Child seat', perDay: 8 },
  ],
  insuranceOptions: [
    { key: 'basic', name: 'Basic', perDay: 0 },
    { key: 'premium', name: 'Premium', perDay: 20 },
  ],
};

describe('calculateRentalPrice', () => {
  it('uses the daily rate for short rentals', () => {
    const quote = calculateRentalPrice({ vehicle, days: 3, rentalSettings: settings, insuranceKey: 'basic' });
    expect(quote.rateBasis).toBe('daily');
    expect(quote.base).toBe(300);
    expect(quote.insuranceTotal).toBe(0);
    expect(quote.taxable).toBe(300);
    expect(quote.tax).toBe(30);
    expect(quote.total).toBe(330);
    expect(quote.deposit).toBe(500);
    expect(quote.currency).toBe('USD');
  });

  it('applies the weekly rate from seven days', () => {
    const quote = calculateRentalPrice({ vehicle, days: 7, rentalSettings: settings });
    expect(quote.rateBasis).toBe('weekly');
    expect(quote.ratePerDay).toBe(85.71);
    expect(quote.base).toBe(600);
  });

  it('applies the monthly rate from twenty-eight days', () => {
    const quote = calculateRentalPrice({ vehicle, days: 30, rentalSettings: settings });
    expect(quote.rateBasis).toBe('monthly');
    expect(quote.ratePerDay).toBe(66.67);
    expect(quote.base).toBe(2000);
  });

  it('adds extras, insurance, delivery and discount before tax', () => {
    const quote = calculateRentalPrice({
      vehicle,
      days: 2,
      rentalSettings: settings,
      insuranceKey: 'premium',
      extraKeys: ['gps', 'child_seat', 'unknown'],
      deliveryFee: 50,
      discount: 25,
    });
    expect(quote.base).toBe(200);
    expect(quote.extras.map((e) => e.key)).toEqual(['gps', 'child_seat']);
    expect(quote.extrasTotal).toBe(26);
    expect(quote.insuranceTotal).toBe(40);
    expect(quote.deliveryFee).toBe(50);
    expect(quote.discount).toBe(25);
    expect(quote.taxable).toBe(291);
    expect(quote.tax).toBe(29.1);
    expect(quote.total).toBe(320.1);
  });

  it('ignores unknown insurance keys and clamps the taxable amount at zero', () => {
    const quote = calculateRentalPrice({
      vehicle,
      days: 1,
      rentalSettings: settings,
      insuranceKey: 'missing',
      deliveryFee: 0,
      discount: 500,
    });
    expect(quote.insurance).toBeNull();
    expect(quote.insuranceTotal).toBe(0);
    expect(quote.taxable).toBe(0);
    expect(quote.total).toBe(0);
  });

  it('falls back to defaults when the vehicle has no rates', () => {
    const quote = calculateRentalPrice({ vehicle: {}, days: 2, rentalSettings: {} });
    expect(quote.base).toBe(0);
    expect(quote.total).toBe(0);
    expect(quote.taxRate).toBe(0.0825);
  });
});
