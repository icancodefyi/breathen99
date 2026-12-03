import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ADMIN_COOKIE, createSessionToken } from '@/lib/admin-session';

const SECRET = 'k'.repeat(40);
let cookieValue: string | undefined;

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => (cookieValue ? { value: cookieValue } : undefined) }),
}));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/env', () => ({
  getServerEnv: () => ({
    ADMIN_PASSWORD: 'correct-horse-battery',
    ORDERS_PASSWORD: 'orders-horse-battery',
    ADMIN_SESSION_SECRET: SECRET,
  }),
  publicEnv: { NEXT_PUBLIC_SITE_URL: 'https://shop.test' },
}));

const { requireAdminApi } = await import('./admin-auth');

const req = (method: string, headers: Record<string, string> = {}) =>
  new Request('https://shop.test/api/admin/x', { method, headers });

beforeEach(() => {
  cookieValue = createSessionToken(SECRET);
});

describe('requireAdminApi', () => {
  it('uses the expected cookie name', () => {
    expect(ADMIN_COOKIE).toMatch(/admin_session$/);
  });

  it('401 without a session', async () => {
    cookieValue = undefined;
    await expect(requireAdminApi(req('GET'))).rejects.toMatchObject({ status: 401 });
  });

  it('401 with a forged session', async () => {
    cookieValue = createSessionToken('z'.repeat(40));
    await expect(requireAdminApi(req('GET'))).rejects.toMatchObject({ status: 401 });
  });

  it('allows a signed-in GET with no Origin header', async () => {
    await expect(requireAdminApi(req('GET'))).resolves.toBe('admin');
  });

  it('allows a signed-in PATCH from our own origin', async () => {
    await expect(requireAdminApi(req('PATCH', { origin: 'https://shop.test' }))).resolves.toBe('admin');
  });

  it('blocks a signed-in PATCH from another origin (CSRF)', async () => {
    await expect(requireAdminApi(req('PATCH', { origin: 'https://evil.test' }))).rejects.toMatchObject({ status: 403 });
  });

  it('blocks a signed-in PATCH with no Origin header', async () => {
    await expect(requireAdminApi(req('PATCH'))).rejects.toMatchObject({ status: 403 });
  });
});

describe('order manager role', () => {
  const own = { origin: 'https://shop.test' };
  beforeEach(() => {
    cookieValue = createSessionToken(SECRET, 3600, Date.now(), 'orders');
  });

  it('can read every admin area', async () => {
    await expect(requireAdminApi(req('GET'))).resolves.toBe('orders');
    await expect(requireAdminApi(req('GET'), 'admin')).resolves.toBe('orders');
  });

  it('can change orders', async () => {
    await expect(requireAdminApi(req('PATCH', own), 'orders')).resolves.toBe('orders');
    await expect(requireAdminApi(req('POST', own), 'orders')).resolves.toBe('orders');
  });

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('cannot %s anything outside orders', async (method) => {
    await expect(requireAdminApi(req(method, own))).rejects.toMatchObject({ status: 403, code: 'read_only' });
    await expect(requireAdminApi(req(method, own), 'admin')).rejects.toMatchObject({ status: 403 });
  });

  it('still needs a valid session and a same-origin request to change orders', async () => {
    await expect(requireAdminApi(req('PATCH', { origin: 'https://evil.test' }), 'orders')).rejects.toMatchObject({
      status: 403,
    });
    cookieValue = undefined;
    await expect(requireAdminApi(req('PATCH', own), 'orders')).rejects.toMatchObject({ status: 401 });
  });

  it('cannot be turned into an admin by editing the cookie', async () => {
    const [payload, sig] = createSessionToken(SECRET, 3600, Date.now(), 'orders').split('.');
    const body = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    const forged = Buffer.from(JSON.stringify({ ...body, role: 'admin' })).toString('base64url');
    cookieValue = `${forged}.${sig}`;
    await expect(requireAdminApi(req('GET'))).rejects.toMatchObject({ status: 401 });
  });
});
