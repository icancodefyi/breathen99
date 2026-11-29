import { describe, expect, it } from 'vitest';
import { couponUpdateSchema, creatorCreateSchema, creatorUpdateSchema } from './admin';

const base = { slug: 'riya', name: 'Riya', discountPct: 10, usageLimit: null, expiresOn: null };

describe('creator and coupon admin input', () => {
  it('accepts a valid creator and strips the @ from the handle', () => {
    const r = creatorCreateSchema.parse({ ...base, handle: '@riya.fit' });
    expect(r.handle).toBe('riya.fit');
  });

  it('turns a blank handle into null', () => {
    expect(creatorCreateSchema.parse({ ...base, handle: '  ' }).handle).toBeNull();
  });

  it('rejects link names that would not work in a URL', () => {
    expect(creatorCreateSchema.safeParse({ ...base, slug: 'Riya Sharma' }).success).toBe(false);
    expect(creatorCreateSchema.safeParse({ ...base, slug: '-riya' }).success).toBe(false);
    expect(creatorCreateSchema.safeParse({ ...base, slug: 'a' }).success).toBe(false);
  });

  it('rejects a discount outside 1–90%', () => {
    expect(creatorCreateSchema.safeParse({ ...base, discountPct: 0 }).success).toBe(false);
    expect(creatorCreateSchema.safeParse({ ...base, discountPct: 91 }).success).toBe(false);
  });

  it('needs at least one field to update', () => {
    expect(couponUpdateSchema.safeParse({}).success).toBe(false);
    expect(couponUpdateSchema.safeParse({ discountPct: 15 }).success).toBe(true);
    expect(creatorUpdateSchema.safeParse({}).success).toBe(false);
    expect(creatorUpdateSchema.safeParse({ active: false }).success).toBe(true);
  });
});
