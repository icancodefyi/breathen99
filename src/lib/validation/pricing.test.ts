import { describe, expect, it } from 'vitest';
import { pricingSchema } from './admin';

const packs = (a: number, b: number, c: number, d: number) => [
  { qty: 1, mrp: 900, price: a },
  { qty: 2, mrp: 1800, price: b },
  { qty: 3, mrp: 2700, price: c },
  { qty: 6, mrp: 5400, price: d },
];

describe('pricingSchema', () => {
  it('accepts a full set of MRPs and prices', () => {
    expect(pricingSchema.safeParse({ packs: packs(495, 1215, 1640, 2700) }).success).toBe(true);
  });

  it('accepts a different MRP for each pack', () => {
    const p = packs(495, 1215, 1640, 2700);
    p[1].mrp = 1900;
    expect(pricingSchema.safeParse({ packs: p }).success).toBe(true);
  });

  it('rejects a missing pack size', () => {
    const bad = [
      { qty: 1, mrp: 900, price: 495 },
      { qty: 2, mrp: 1800, price: 1215 },
      { qty: 4, mrp: 3600, price: 1968 },
      { qty: 6, mrp: 5400, price: 2700 },
    ];
    expect(pricingSchema.safeParse({ packs: bad }).success).toBe(false);
  });

  it('rejects zero, negative and fractional prices and MRPs', () => {
    expect(pricingSchema.safeParse({ packs: packs(0, 1215, 1640, 2700) }).success).toBe(false);
    expect(pricingSchema.safeParse({ packs: packs(-5, 1215, 1640, 2700) }).success).toBe(false);
    const fractionalMrp = packs(495, 1215, 1640, 2700);
    fractionalMrp[0].mrp = 900.5;
    expect(pricingSchema.safeParse({ packs: fractionalMrp }).success).toBe(false);
  });

  it('rejects an absurd price', () => {
    expect(pricingSchema.safeParse({ packs: packs(495, 1215, 1640, 2000000) }).success).toBe(false);
  });
});
