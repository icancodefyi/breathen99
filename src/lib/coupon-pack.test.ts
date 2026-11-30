import { describe, expect, it } from 'vitest';
import { couponAppliesToPack, couponPackLabel } from './coupon-pack';
import { couponCreateSchema, couponUpdateSchema } from './validation/admin';

describe('couponAppliesToPack', () => {
  it('applies a coupon with no pack setting to every pack', () => {
    for (const qty of [1, 2, 6]) {
      expect(couponAppliesToPack(null, qty)).toBe(true);
      expect(couponAppliesToPack(undefined, qty)).toBe(true);
    }
  });

  it('applies a pack-specific coupon only to that pack', () => {
    expect(couponAppliesToPack(2, 2)).toBe(true);
    expect(couponAppliesToPack(2, 1)).toBe(false);
    expect(couponAppliesToPack(2, 6)).toBe(false);
  });
});

describe('couponPackLabel', () => {
  it('names the pack in plain words', () => {
    expect(couponPackLabel(null)).toBe('All packs');
    expect(couponPackLabel(undefined)).toBe('All packs');
    expect(couponPackLabel(1)).toBe('1 can');
    expect(couponPackLabel(6)).toBe('Pack of 6');
  });
});

const base = { code: 'PACK2', discountPct: 10, usageLimit: null, expiresOn: null };

describe('coupon pack validation', () => {
  it('accepts each pack size and "all packs"', () => {
    for (const packQty of [1, 2, 6, null]) {
      expect(couponCreateSchema.safeParse({ ...base, packQty }).success).toBe(true);
    }
  });

  it('defaults to every pack when no pack is sent', () => {
    const parsed = couponCreateSchema.parse(base);
    expect(parsed.packQty).toBeNull();
  });

  it('rejects a pack size that does not exist', () => {
    expect(couponCreateSchema.safeParse({ ...base, packQty: 3 }).success).toBe(false);
    expect(couponCreateSchema.safeParse({ ...base, packQty: 4 }).success).toBe(false);
    expect(couponCreateSchema.safeParse({ ...base, packQty: 0 }).success).toBe(false);
  });

  it('lets an edit change only the pack', () => {
    expect(couponUpdateSchema.safeParse({ packQty: 6 }).success).toBe(true);
    expect(couponUpdateSchema.safeParse({ packQty: 3 }).success).toBe(false);
    expect(couponUpdateSchema.safeParse({ packQty: null }).success).toBe(true);
    expect(couponUpdateSchema.safeParse({ packQty: 5 }).success).toBe(false);
  });
});
