import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpError } from '@/lib/http';
import { readSessionToken } from '@/lib/admin-session';

const set = vi.fn();
const enforceRateLimit = vi.fn();
let config: { password: string; secret: string } | null;

vi.mock('next/headers', () => ({ cookies: async () => ({ set }) }));
vi.mock('@/server/services/rate-limit', () => ({ enforceRateLimit }));
vi.mock('@/server/services/admin-auth', () => ({ getOrdersConfig: () => config }));

const { POST } = await import('./route');

const call = (body: unknown) =>
  POST(new Request('http://x/api/admin/ordermanager/login', { method: 'POST', body: JSON.stringify(body) }));

beforeEach(() => {
  vi.clearAllMocks();
  enforceRateLimit.mockResolvedValue(undefined);
  config = { password: 'orders-horse-battery', secret: 's'.repeat(40) };
});

describe('POST /api/admin/ordermanager/login', () => {
  it('signs in with the order manager password and sets an orders-only session', async () => {
    const res = await call({ password: 'orders-horse-battery' });
    expect(res.status).toBe(200);
    const [, token, opts] = set.mock.calls[0];
    expect(readSessionToken(token, 's'.repeat(40))).toEqual({ role: 'orders' });
    expect(opts).toMatchObject({ httpOnly: true, sameSite: 'strict', path: '/' });
  });

  it('does not accept any other password, including the admin one', async () => {
    const res = await call({ password: 'correct-horse-battery' });
    expect(res.status).toBe(401);
    expect(set).not.toHaveBeenCalled();
  });

  it('is switched off (503) when ORDERS_PASSWORD is not set', async () => {
    config = null;
    const res = await call({ password: 'orders-horse-battery' });
    expect(res.status).toBe(503);
    expect(set).not.toHaveBeenCalled();
  });

  it('returns 429 once the rate limit is hit', async () => {
    enforceRateLimit.mockRejectedValueOnce(new HttpError(429, 'Too many requests.'));
    const res = await call({ password: 'orders-horse-battery' });
    expect(res.status).toBe(429);
    expect(set).not.toHaveBeenCalled();
  });

  it('rejects an empty or malformed body', async () => {
    expect((await call({})).status).toBe(400);
    expect((await call({ password: '' })).status).toBe(400);
  });
});
