import { describe, expect, it } from 'vitest';
import { customerSchema } from './order';

const base = {
  name: 'Rahul Sharma',
  phone: '9876543210',
  address: '12 Test Street, Area',
  city: 'Mumbai',
  pin: '400001',
  state: 'Maharashtra',
};

describe('optional customer email', () => {
  it('accepts a blank email and stores none', () => {
    const r = customerSchema.safeParse({ ...base, email: '' });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBeUndefined();
  });
  it('accepts a missing email', () => {
    expect(customerSchema.safeParse(base).success).toBe(true);
  });
  it('still rejects a mistyped email', () => {
    expect(customerSchema.safeParse({ ...base, email: 'rahul@' }).success).toBe(false);
  });
  it('lowercases a given email', () => {
    const r = customerSchema.safeParse({ ...base, email: ' Rahul@Example.COM ' });
    expect(r.success && r.data.email).toBe('rahul@example.com');
  });
});
