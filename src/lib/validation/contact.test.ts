import { describe, expect, it } from 'vitest';
import { contactSchema } from './contact';

const ok = {
  name: 'Riya Sharma',
  email: 'riya@example.com',
  topic: 'order',
  message: 'Where is my order? It was placed on Monday.',
  website: '',
};

describe('contactSchema', () => {
  it('accepts a message with an email', () => {
    expect(contactSchema.safeParse(ok).success).toBe(true);
  });

  it('accepts a message with only a mobile number, cleaning spaces and dashes', () => {
    const r = contactSchema.safeParse({ ...ok, email: '', phone: '98693 23232' });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.phone).toBe('9869323232');
  });

  it('needs a way to reply', () => {
    expect(contactSchema.safeParse({ ...ok, email: '', phone: '' }).success).toBe(false);
  });

  it('rejects a bad email or a bad mobile number', () => {
    expect(contactSchema.safeParse({ ...ok, email: 'not-an-email' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...ok, email: '', phone: '12345' }).success).toBe(false);
  });

  it('needs a topic and a real message', () => {
    expect(contactSchema.safeParse({ ...ok, topic: 'spam' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...ok, message: 'hi' }).success).toBe(false);
  });

  it('treats a missing website field as empty', () => {
    const { website: _unused, ...rest } = ok;
    void _unused;
    const r = contactSchema.safeParse(rest);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.website).toBe('');
  });
});
