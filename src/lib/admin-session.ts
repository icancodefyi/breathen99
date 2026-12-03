import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

/** Cookies are only marked Secure (and the __Host- prefix only used) when the site is served over https. */
export function cookiesSecure(): boolean {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? '').startsWith('https://');
}

export const ADMIN_COOKIE = cookiesSecure() ? '__Host-admin_session' : 'admin_session';
export const ADMIN_SESSION_TTL_SEC = 60 * 60 * 8; // 8 hours

/**
 * Cookie attributes, shared by login and logout. They MUST match: a `__Host-` cookie
 * can only be set or cleared by a Set-Cookie that also carries `Secure`, so clearing
 * with different attributes would silently leave the session alive.
 */
export function sessionCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: cookiesSecure(),
    sameSite: 'strict' as const,
    path: '/',
    maxAge,
  };
}

const b64 = (buf: Buffer | string) => Buffer.from(buf).toString('base64url');

function sign(payload: string, secret: string) {
  return createHmac('sha256', secret).update(payload).digest();
}

/** 'admin' can do everything. 'orders' can manage orders and only view the rest. */
export type AdminRole = 'admin' | 'orders';

/**
 * Signed, expiring session token: base64url(payload).base64url(hmac). Contains no secrets.
 * The role is inside the signed payload, so it cannot be changed without the secret.
 */
export function createSessionToken(
  secret: string,
  ttlSec = ADMIN_SESSION_TTL_SEC,
  nowMs = Date.now(),
  role: AdminRole = 'admin',
): string {
  const payload = b64(JSON.stringify({ exp: Math.floor(nowMs / 1000) + ttlSec, role }));
  return `${payload}.${b64(sign(payload, secret))}`;
}

/**
 * Checks the signature and expiry and returns the role, or null when the token is not valid.
 * A token made before roles existed has no role and counts as a full admin.
 */
export function readSessionToken(
  token: string | undefined | null,
  secret: string,
  nowMs = Date.now(),
): { role: AdminRole } | null {
  if (!token || token.length > 512) return null;
  const [payload, sig, extra] = token.split('.');
  if (!payload || !sig || extra !== undefined) return null;

  const expected = sign(payload, secret);
  let given: Buffer;
  try {
    given = Buffer.from(sig, 'base64url');
  } catch {
    return null;
  }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;

  try {
    const { exp, role } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      exp?: unknown;
      role?: unknown;
    };
    if (typeof exp !== 'number' || exp <= Math.floor(nowMs / 1000)) return null;
    if (role === undefined || role === 'admin') return { role: 'admin' };
    if (role === 'orders') return { role: 'orders' };
    return null;
  } catch {
    return null;
  }
}

/** True for any valid session, whatever its role. */
export function verifySessionToken(token: string | undefined | null, secret: string, nowMs = Date.now()): boolean {
  return readSessionToken(token, secret, nowMs) !== null;
}

/** Constant-time password comparison (hashes first so lengths never leak). */
export function passwordMatches(input: string, expected: string): boolean {
  const a = createHash('sha256').update(input).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}
