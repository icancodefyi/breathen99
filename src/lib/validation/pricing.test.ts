import { describe, expect, it } from 'vitest';
import { pricingSchema } from './admin';

const packs = (a: number, b: number, c: number, d: number) => [
  { qty: 1, price: a },
  { qty: 2, price: b },
  { qty: 3, price: c },
  { qty: 6, price: d },
];

describe('pricingSchema', () => {
  it('accepts a full set of prices', () => {
    expect(pricingSchema.safeParse({ mrpPrice: 900, packs: packs(495, 1215, 1640, 2700) }).success).toBe(true);
  });

  it('rejects a missing pack size', () => {
    const bad = [
      { qty: 1, price: 495 },
      { qty: 2, price: 1215 },
      { qty: 4, price: 1968 },
      { qty: 6, price: 2700 },
    ];
    expect(pricingSchema.safeParse({ mrpPrice: 900, packs: bad }).success).toBe(false);
  });

  it('rejects zero, negative and fractional prices', () => {
    expect(pricingSchema.safeParse({ mrpPrice: 900, packs: packs(0, 1215, 1640, 2700) }).success).toBe(false);
    expect(pricingSchema.safeParse({ mrpPrice: 900, packs: packs(-5, 1215, 1640, 2700) }).success).toBe(false);
    expect(pricingSchema.safeParse({ mrpPrice: 900.5, packs: packs(495, 1215, 1640, 2700) }).success).toBe(false);
  });

  it('rejects an absurd price', () => {
    expect(pricingSchema.safeParse({ mrpPrice: 900, packs: packs(495, 1215, 1640, 2000000) }).success).toBe(false);
  });
});
