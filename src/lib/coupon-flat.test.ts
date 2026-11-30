import { describe, expect, it } from 'vitest';
import { pricingDefaults } from '@/config/pricing';
import { calcPrices, couponDiscountLabel, type PriceTable } from './pricing';
import { couponCreateSchema } from './validation/admin';

const table: PriceTable = { packs: pricingDefaults.packs.map((p) => ({ ...p })) };
const base = { code: 'FLAT100', usageLimit: null, expiresOn: null };

describe('flat rupee coupons', () => {
  it('takes the flat amount off the MRP, beyond the standard discount', () => {
    const p = calcPrices(table, 2, 0, 700);
    expect(p.couponAmt).toBe(160);
    expect(p.couponFlat).toBe(700);
    expect(p.couponPct).toBe(0);
    expect(p.total).toBe(1100);
  });

  it('never takes more than the MRP', () => {
    const p = calcPrices(table, 1, 0, 5000);
    expect(p.couponFlat).toBe(900);
    expect(p.total).toBe(0);
  });

  it('keeps percentage coupons working, measured from the MRP', () => {
    const p = calcPrices(table, 1, 40, 0);
    expect(p.couponAmt).toBe(135);
    expect(p.couponFlat).toBe(0);
    expect(p.total).toBe(540);
  });

  it('uses the flat amount when both are given', () => {
    const p = calcPrices(table, 6, 10, 200);
    expect(p.couponFlat).toBe(200);
    expect(p.couponAmt).toBe(0);
    expect(p.total).toBe(3240);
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

describe('fixed-price coupon validation', () => {
  const fixedPrices = [
    { qty: 1, price: 625 },
    { qty: 2, price: 1200 },
    { qty: 6, price: 3100 },
  ];
  it('accepts a fixed coupon with a price for 1, 2 and 6 cans', () => {
    expect(
      couponCreateSchema.safeParse({ ...base, code: 'OMPHYSIO', discountType: 'fixed', fixedPrices }).success,
    ).toBe(true);
  });
  it('rejects a fixed coupon missing a pack price', () => {
    expect(
      couponCreateSchema.safeParse({
        ...base,
        code: 'OMPHYSIO',
        discountType: 'fixed',
        fixedPrices: fixedPrices.slice(0, 2),
      }).success,
    ).toBe(false);
  });
});

describe('per-can coupons: a percentage or a rupee amount for each can', () => {
  const offers = [
    { qty: 1, type: 'percent' as const, value: 30 },
    { qty: 2, type: 'flat' as const, value: 100 },
    { qty: 6, type: 'percent' as const, value: 40 },
  ];
  it('accepts a per-can coupon with a % or ₹ offer for 1, 2 and 6 cans', () => {
    expect(couponCreateSchema.safeParse({ ...base, code: 'DRX', packOffers: offers }).success).toBe(true);
  });
  it('rejects a per-can coupon missing a pack', () => {
    expect(couponCreateSchema.safeParse({ ...base, code: 'DRX', packOffers: offers.slice(0, 2) }).success).toBe(false);
  });
  it('rejects a percentage above 90', () => {
    const bad = [{ ...offers[0], value: 95 }, offers[1], offers[2]];
    expect(couponCreateSchema.safeParse({ ...base, code: 'DRX', packOffers: bad }).success).toBe(false);
  });
  it('gives each pack its own percentage off the MRP', () => {
    const t: PriceTable = { packs: pricingDefaults.packs.map((p) => ({ ...p })) };
    expect(calcPrices(t, 1, 30).total).toBe(630);
    expect(calcPrices(t, 6, 40).total).toBe(3240);
  });
  it('gives a rupee offer off the MRP for its pack', () => {
    const t: PriceTable = { packs: pricingDefaults.packs.map((p) => ({ ...p })) };
    // 2 cans: ₹100 off the MRP of ₹1,800 is ₹1,700 before the standard discount; the standard 30% is bigger, so the price stays 1,260.
    expect(calcPrices(t, 2, 0, 100).total).toBe(1260);
    expect(calcPrices(t, 2, 0, 800).total).toBe(1000);
  });
});
