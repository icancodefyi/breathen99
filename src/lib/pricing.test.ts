import { describe, expect, it } from 'vitest';
import { pricingDefaults } from '@/config/pricing';
import { calcPrices, getPack, perCan, type PriceTable } from './pricing';

const table: PriceTable = { mrpPrice: pricingDefaults.mrpPrice, packs: [...pricingDefaults.packs] };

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
      mrpPrice: 900,
      packs: [
        { qty: 1, price: 500 },
        { qty: 2, price: 950 },
        { qty: 3, price: 1400 },
        { qty: 6, price: 2600 },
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
