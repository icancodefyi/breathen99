import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookiesSecure, sessionCookieOptions } from './admin-session';

export const CREATOR_COOKIE = cookiesSecure() ? '__Host-creator_session' : 'creator_session';
export const CREATOR_SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

/** "lax", not "strict": creators open their dashboard from links in chats and email. */
export function creatorCookieOptions(maxAge: number) {
  return { ...sessionCookieOptions(maxAge), sameSite: 'lax' as const };
}

/** A separate key from the admin's, so a creator token can never pass as an admin token. */
function sign(payload: string, secret: string) {
  const key = createHmac('sha256', secret).update('creator-session').digest();
  return createHmac('sha256', key).update(payload).digest();
}

export interface CreatorSession {
  slug: string;
  /** The password version the session was made with. */
  version: string;
}

export function createCreatorToken(
  secret: string,
  { slug, version }: CreatorSession,
  ttlSec = CREATOR_SESSION_TTL_SEC,
  nowMs = Date.now(),
): string {
  const payload = Buffer.from(JSON.stringify({ exp: Math.floor(nowMs / 1000) + ttlSec, slug, v: version })).toString(
    'base64url',
  );
  return `${payload}.${sign(payload, secret).toString('base64url')}`;
}

export function readCreatorToken(
  token: string | undefined | null,
  secret: string,
  nowMs = Date.now(),
): CreatorSession | null {
  if (!token || token.length > 512) return null;
  const [payload, sig, extra] = token.split('.');
  if (!payload || !sig || extra !== undefined) return null;
  const expected = sign(payload, secret);
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const { exp, slug, v } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof exp !== 'number' || exp <= Math.floor(nowMs / 1000)) return null;
    if (typeof slug !== 'string' || typeof v !== 'string') return null;
    return { slug, version: v };
  } catch {
    return null;
  }
}
