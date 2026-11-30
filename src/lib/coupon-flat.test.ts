import { describe, expect, it } from 'vitest';
import { pricingDefaults } from '@/config/pricing';
import { calcPrices, couponDiscountLabel, type PriceTable } from './pricing';
import { couponCreateSchema } from './validation/admin';

const table: PriceTable = { packs: pricingDefaults.packs.map((p) => ({ ...p })) };
const base = { code: 'FLAT100', usageLimit: null, expiresOn: null };

describe('flat rupee coupons', () => {
  it('takes the flat amount off the pack price', () => {
    const p = calcPrices(table, 2, 0, 100);
    expect(p.couponAmt).toBe(100);
    expect(p.couponFlat).toBe(100);
    expect(p.couponPct).toBe(0);
    expect(p.total).toBe(1215 - 100);
  });

  it('never takes more than the pack price', () => {
    const p = calcPrices(table, 1, 0, 5000);
    expect(p.couponAmt).toBe(495);
    expect(p.total).toBe(0);
  });

  it('keeps percentage coupons working as before', () => {
    const p = calcPrices(table, 1, 10, 0);
    expect(p.couponAmt).toBe(50);
    expect(p.couponFlat).toBe(0);
    expect(p.total).toBe(445);
  });

  it('uses the flat amount when both are given', () => {
    const p = calcPrices(table, 3, 10, 200);
    expect(p.couponAmt).toBe(200);
  });

  it('describes a discount in plain words', () => {
    expect(couponDiscountLabel(10)).toBe('10% off');
    expect(couponDiscountLabel(0, 100)).toBe('₹100 off');
    expect(couponDiscountLabel(0, 1500)).toBe('₹1,500 off');
  });
});

describe('flat rupee coupon validation', () => {
  it('accepts a flat coupon with a rupee amount', () => {
    expect(couponCreateSchema.safeParse({ ...base, discountType: 'flat', discountRupees: 100 }).success).toBe(true);
  });

  it('rejects a flat coupon without a rupee amount', () => {
    expect(couponCreateSchema.safeParse({ ...base, discountType: 'flat', discountPct: 10 }).success).toBe(false);
  });

  it('still requires a percentage for a percentage coupon', () => {
    expect(couponCreateSchema.safeParse({ ...base, discountType: 'percent', discountPct: 10 }).success).toBe(true);
    expect(couponCreateSchema.safeParse({ ...base, discountType: 'percent', discountRupees: 100 }).success).toBe(false);
  });

  it('defaults to a percentage coupon for older forms', () => {
    expect(couponCreateSchema.safeParse({ ...base, discountPct: 10 }).success).toBe(true);
  });

  it('rejects a zero or negative flat amount', () => {
    expect(couponCreateSchema.safeParse({ ...base, discountType: 'flat', discountRupees: 0 }).success).toBe(false);
    expect(couponCreateSchema.safeParse({ ...base, discountType: 'flat', discountRupees: -5 }).success).toBe(false);
  });
});
