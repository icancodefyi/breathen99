import { afterEach, describe, expect, it } from 'vitest';
import { creatorCreateSchema } from './validation/admin';
import { publicOrigin } from './public-origin';

const original = process.env.NEXT_PUBLIC_SITE_URL;
afterEach(() => {
  if (original === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
  else process.env.NEXT_PUBLIC_SITE_URL = original;
});

describe('publicOrigin', () => {
  it('uses the configured site URL, not the internal address behind the proxy', () => {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://breathen99.com';
    expect(publicOrigin(new Request('http://0.0.0.0:3000/c/reza-rizvi'))).toBe('https://breathen99.com');
  });

  it('falls back to the forwarded host when no site URL is set', () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    const req = new Request('http://0.0.0.0:3000/c/x', {
      headers: { 'x-forwarded-host': 'breathen99.com', 'x-forwarded-proto': 'https' },
    });
    expect(publicOrigin(req)).toBe('https://breathen99.com');
  });
});

describe('creator coupon types', () => {
  const base = { slug: 'reza-rizvi', name: 'Reza Rizvi', usageLimit: null, expiresOn: null };
  it('accepts a flat rupee creator coupon', () => {
    expect(creatorCreateSchema.safeParse({ ...base, discountType: 'flat', discountRupees: 100 }).success).toBe(true);
  });
  it('requires the amount that matches the type', () => {
    expect(creatorCreateSchema.safeParse({ ...base, discountType: 'flat', discountPct: 10 }).success).toBe(false);
    expect(creatorCreateSchema.safeParse({ ...base, discountPct: 10 }).success).toBe(true);
  });
});

describe('publicOrigin with an internal request address', () => {
  it('never returns 0.0.0.0', () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    expect(publicOrigin(new Request('http://0.0.0.0:3000/t/x', { headers: { host: '0.0.0.0:3000' } }))).not.toContain(
      '0.0.0.0',
    );
  });
});
