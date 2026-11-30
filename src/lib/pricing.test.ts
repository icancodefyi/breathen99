import { describe, expect, it } from 'vitest';
import { pricingDefaults } from '@/config/pricing';
import { calcPrices, getPack, standardPriceOf, type PriceTable } from './pricing';

const table: PriceTable = { packs: pricingDefaults.packs.map((p) => ({ ...p })) };

describe('standard prices come off the MRP', () => {
  it('gives 675 for one can (MRP 900, 25% off)', () => {
    const c = calcPrices(table, 1);
    expect(c.mrpTotal).toBe(900);
    expect(c.standardAmt).toBe(225);
    expect(c.packPrice).toBe(675);
    expect(c.total).toBe(675);
  });

  it('gives 1260 for pack of 2 (MRP 1800, 30% off) and 3240 for pack of 6 (MRP 5400, 40% off)', () => {
    expect(calcPrices(table, 2).total).toBe(1260);
    expect(calcPrices(table, 6).total).toBe(3240);
  });

  it('has no pack of 3', () => {
    expect(getPack(table, 3)).toBeUndefined();
    expect(() => calcPrices(table, 3)).toThrow();
  });

  it('uses the edited MRP and discount, not the defaults', () => {
    const edited: PriceTable = {
      packs: [
        { qty: 1, mrp: 1000, discountPct: 20 },
        { qty: 2, mrp: 2000, discountPct: 30 },
        { qty: 6, mrp: 6000, discountPct: 40 },
      ],
    };
    expect(calcPrices(edited, 1).total).toBe(800);
    expect(standardPriceOf(edited.packs[2])).toBe(3600);
  });

  it('never returns a fractional rupee total', () => {
    for (const q of [1, 2, 6])
      for (const c of [0, 5, 10, 25, 33, 90]) expect(Number.isInteger(calcPrices(table, q, c).total)).toBe(true);
  });
});

describe('percentage coupons come off the MRP', () => {
  it('a 30% doctor code on one can gives 630 (900 less 270), not 675', () => {
    const c = calcPrices(table, 1, 30);
    expect(c.couponAmt).toBe(45);
    expect(c.total).toBe(630);
  });

  it('a 25% standard-equal code adds nothing on top of the standard discount', () => {
    const c = calcPrices(table, 1, 25);
    expect(c.couponAmt).toBe(0);
    expect(c.total).toBe(675);
  });

  it('a weaker code never raises the price', () => {
    expect(calcPrices(table, 2, 10).total).toBe(1260);
  });
});

describe('flat rupee coupons come off the MRP', () => {
  it('a flat amount bigger than the standard discount takes the difference', () => {
    const c = calcPrices(table, 1, 0, 500);
    expect(c.couponFlat).toBe(500);
    expect(c.couponAmt).toBe(275);
    expect(c.total).toBe(400);
  });

  it('a flat amount is capped at the MRP', () => {
    const c = calcPrices(table, 1, 0, 5000);
    expect(c.couponFlat).toBe(900);
    expect(c.total).toBe(0);
  });

  it('a flat amount weaker than the standard discount changes nothing', () => {
    expect(calcPrices(table, 2, 0, 100).total).toBe(1260);
  });
});

describe('fixed-price coupons (Om Physio)', () => {
  const fixed = [
    { qty: 1, price: 625 },
    { qty: 2, price: 1200 },
    { qty: 6, price: 3100 },
  ];
  const priceOf = (qty: number) => fixed.find((f) => f.qty === qty)!.price;

  it('sets 625 for one can, 1200 for two and 3100 for six', () => {
    expect(calcPrices(table, 1, 0, 0, priceOf(1)).total).toBe(625);
    expect(calcPrices(table, 2, 0, 0, priceOf(2)).total).toBe(1200);
    expect(calcPrices(table, 6, 0, 0, priceOf(6)).total).toBe(3100);
  });

  it('shows the rupee saving off the MRP: 275, 600 and 2300', () => {
    for (const q of [1, 2, 6]) {
      const c = calcPrices(table, q, 0, 0, priceOf(q));
      expect(c.mrpTotal - c.total).toBe({ 1: 275, 2: 600, 6: 2300 }[q]);
    }
  });

  it('never raises the price above the standard price', () => {
    expect(calcPrices(table, 1, 0, 0, 900).total).toBe(675);
  });

  it('does not stack on the standard discount (no double discount)', () => {
    const c = calcPrices(table, 1, 0, 0, 625);
    expect(c.total).toBe(625);
    expect(c.packPrice - c.couponAmt).toBe(625);
  });
});
