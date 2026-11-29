import { describe, expect, it } from 'vitest';
import { pricingDefaults } from '@/config/pricing';
import { calcPrices, getPack, packDiscount, perCan, type PriceTable } from './pricing';

const table: PriceTable = { packs: pricingDefaults.packs.map((p) => ({ ...p })) };

describe('pack prices', () => {
  it('charges the listed pack price', () => {
    expect(calcPrices(table, 1).total).toBe(495);
    expect(calcPrices(table, 2).total).toBe(1215);
    expect(calcPrices(table, 3).total).toBe(1640);
    expect(calcPrices(table, 6).total).toBe(2700);
  });

  it('rejects a quantity that is not a pack', () => {
    expect(getPack(table, 4)).toBeUndefined();
    expect(() => calcPrices(table, 4)).toThrow();
  });

  it('uses the edited prices, not the defaults', () => {
    const edited: PriceTable = {
      packs: [
        { qty: 1, mrp: 900, price: 500 },
        { qty: 2, mrp: 1800, price: 950 },
        { qty: 3, mrp: 2700, price: 1400 },
        { qty: 6, mrp: 5400, price: 2600 },
      ],
    };
    expect(calcPrices(edited, 1).total).toBe(500);
    expect(calcPrices(edited, 6).total).toBe(2600);
  });

  it('shows the price per can', () => {
    expect(perCan(table.packs[0])).toBe(495);
    expect(perCan(table.packs[2])).toBe(547);
    expect(perCan(table.packs[3])).toBe(450);
  });

  it('applies a coupon on top of the pack price', () => {
    expect(calcPrices(table, 1, 10).couponAmt).toBe(50);
    expect(calcPrices(table, 1, 10).total).toBe(445);
    expect(calcPrices(table, 6, 10).total).toBe(2700 - 270);
  });

  it('never returns a fractional rupee total', () => {
    for (const q of [1, 2, 3, 6])
      for (const c of [0, 5, 10, 33, 90]) expect(Number.isInteger(calcPrices(table, q, c).total)).toBe(true);
  });
});

describe('MRP per pack', () => {
  it('shows each pack its own MRP, separate from the others', () => {
    const t: PriceTable = {
      packs: [
        { qty: 1, mrp: 900, price: 495 },
        { qty: 2, mrp: 1900, price: 1215 },
        { qty: 3, mrp: 2700, price: 1640 },
        { qty: 6, mrp: 5400, price: 2700 },
      ],
    };
    expect(calcPrices(t, 2).mrpTotal).toBe(1900);
    expect(calcPrices(t, 1).mrpTotal).toBe(900);
  });

  it('calculates the discount from the pack MRP, never negative', () => {
    expect(packDiscount({ qty: 2, mrp: 1800, price: 1215 })).toEqual({ amount: 585, pct: 33 });
    expect(packDiscount({ qty: 2, mrp: 1000, price: 1215 })).toEqual({ amount: 0, pct: 0 });
  });
});
