import { beforeEach, describe, expect, it, vi } from 'vitest';

const sendContactMessage = vi.fn();
let configured = true;

vi.mock('@/server/services/rate-limit', () => ({ enforceRateLimit: vi.fn().mockResolvedValue(undefined) }));
vi.mock('@/server/services/email', () => ({ isEmailConfigured: () => configured }));
vi.mock('@/server/services/contact', () => ({ sendContactMessage: (...a: unknown[]) => sendContactMessage(...a) }));

const { POST } = await import('./route');

const body = {
  name: 'Riya Sharma',
  email: 'riya@example.com',
  phone: '',
  topic: 'partnership',
  message: 'We run a gym in Pune and would like to talk about stocking breathEN.',
  website: '',
};
const call = (b: unknown) => POST(new Request('http://x/api/contact', { method: 'POST', body: JSON.stringify(b) }));

beforeEach(() => {
  vi.clearAllMocks();
  configured = true;
});

describe('POST /api/contact', () => {
  it('sends a valid message and returns 201', async () => {
    const res = await call(body);
    expect(res.status).toBe(201);
    expect(sendContactMessage).toHaveBeenCalledTimes(1);
  });

  it('quietly drops a message that filled the hidden field, but looks successful', async () => {
    const res = await call({ ...body, website: 'http://spam.example' });
    expect(res.status).toBe(200);
    expect(sendContactMessage).not.toHaveBeenCalled();
  });

  it('rejects an invalid message with a 400', async () => {
    expect((await call({ ...body, email: '', phone: '' })).status).toBe(400);
    expect(sendContactMessage).not.toHaveBeenCalled();
  });

  it('says so clearly when email is not configured, and points to WhatsApp', async () => {
    configured = false;
    const res = await call(body);
    expect(res.status).toBe(503);
    expect((await res.json()).error).toMatch(/WhatsApp/);
    expect(sendContactMessage).not.toHaveBeenCalled();
  });
});
