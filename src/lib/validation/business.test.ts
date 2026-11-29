import { describe, expect, it } from 'vitest';
import { businessSchema } from './order';

const billing = {
  address: '1st Floor, Plot No. C39A, Gami Industrial Park',
  city: 'Navi Mumbai',
  state: 'Maharashtra',
  pin: '400705',
};

describe('businessSchema', () => {
  it('accepts a company with a valid GSTIN', () => {
    const r = businessSchema.safeParse({ companyName: 'O2nergy Wellness', gstin: '27AADCO9516D1ZG', billing });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.gstin).toBe('27AADCO9516D1ZG');
  });

  it('lets the GSTIN be left blank', () => {
    const r = businessSchema.safeParse({ companyName: 'Acme Gyms', gstin: '', billing });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.gstin).toBeNull();
  });

  it('rejects a GSTIN of the wrong shape', () => {
    expect(businessSchema.safeParse({ companyName: 'Acme', gstin: '12345', billing }).success).toBe(false);
  });

  it('needs a company name and a complete billing address', () => {
    expect(businessSchema.safeParse({ companyName: 'A', gstin: '', billing }).success).toBe(false);
    expect(
      businessSchema.safeParse({ companyName: 'Acme', gstin: '', billing: { ...billing, pin: '123' } }).success,
    ).toBe(false);
    expect(
      businessSchema.safeParse({ companyName: 'Acme', gstin: '', billing: { ...billing, state: 'Atlantis' } }).success,
    ).toBe(false);
  });
});
