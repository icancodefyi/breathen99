import { describe, expect, it } from 'vitest';
import { pricingSchema } from './admin';

const packs = (a: number, b: number, c: number) => [
  { qty: 1, mrp: 900, discountPct: a },
  { qty: 2, mrp: 1800, discountPct: b },
  { qty: 6, mrp: 5400, discountPct: c },
];

describe('pricingSchema', () => {
  it('accepts a full set of MRPs and discounts for 1, 2 and 6 cans', () => {
    expect(pricingSchema.safeParse({ packs: packs(25, 30, 40) }).success).toBe(true);
  });

  it('rejects a missing pack size', () => {
    const bad = [
      { qty: 1, mrp: 900, discountPct: 25 },
      { qty: 2, mrp: 1800, discountPct: 30 },
      { qty: 3, mrp: 2700, discountPct: 30 },
    ];
    expect(pricingSchema.safeParse({ packs: bad }).success).toBe(false);
  });

  it('rejects a discount above 90% or below 0', () => {
    expect(pricingSchema.safeParse({ packs: packs(95, 30, 40) }).success).toBe(false);
    expect(pricingSchema.safeParse({ packs: packs(-1, 30, 40) }).success).toBe(false);
  });

  it('rejects a zero or fractional MRP', () => {
    const zero = packs(25, 30, 40);
    zero[0].mrp = 0;
    expect(pricingSchema.safeParse({ packs: zero }).success).toBe(false);
    const fractional = packs(25, 30, 40);
    fractional[0].mrp = 900.5;
    expect(pricingSchema.safeParse({ packs: fractional }).success).toBe(false);
  });

  it('rejects an absurd MRP', () => {
    const big = packs(25, 30, 40);
    big[2].mrp = 2000000;
    expect(pricingSchema.safeParse({ packs: big }).success).toBe(false);
  });
});
