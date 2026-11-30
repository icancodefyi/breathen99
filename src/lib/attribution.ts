import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';

/**
 * Where an order came from: a creator's link and the UTM tags on it. Set by the /c/<slug> link route
 * as a cookie, read back when the order is created, and stored on the order for the admin reports.
 */
export const ATTRIBUTION_COOKIE = 'brx_ref';
export const ATTRIBUTION_MAX_AGE = 60 * 60 * 24 * 30;

export interface Attribution {
  creatorSlug: string | null;
  /** The admin-made tracking link (email, Instagram, Telegram, ...) the visitor came through. */
  trackingSlug?: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
}

/** Lowercase letters, numbers, dot, dash and underscore only. Anything else is dropped. */
export function cleanTag(value: string | null | undefined): string | null {
  if (!value) return null;
  const t = value.trim().toLowerCase().slice(0, 60);
  return /^[a-z0-9._-]+$/.test(t) ? t : null;
}

export function utmFromParams(params: URLSearchParams) {
  return {
    utmSource: cleanTag(params.get('utm_source')),
    utmMedium: cleanTag(params.get('utm_medium')),
    utmCampaign: cleanTag(params.get('utm_campaign')),
  };
}

const attributionSchema = z.object({
  creatorSlug: z.string().max(60).nullable(),
  trackingSlug: z.string().max(60).nullable().optional(),
  utmSource: z.string().max(60).nullable(),
  utmMedium: z.string().max(60).nullable(),
  utmCampaign: z.string().max(60).nullable(),
});

/** The key that signs the cookie. Derived from the admin session secret, so no extra setting is needed. */
function macFor(body: string, secret: string): Buffer {
  const key = createHmac('sha256', secret).update('brx-attribution').digest();
  return createHmac('sha256', key).update(body).digest();
}

/**
 * Writes the cookie as body.signature. The signature stops a visitor from typing in a creator's name
 * to send their own order to that creator.
 */
export function encodeAttribution(a: Attribution, secret: string): string {
  const body = Buffer.from(JSON.stringify(a)).toString('base64url');
  return encodeURIComponent(`${body}.${macFor(body, secret).toString('base64url')}`);
}

/** Reads the cookie back. Anything unsigned, tampered with or malformed is treated as no attribution. */
export function decodeAttribution(raw: string | undefined, secret: string): Attribution | null {
  if (!raw || !secret) return null;
  try {
    const [body, sig, extra] = decodeURIComponent(raw).split('.');
    if (!body || !sig || extra !== undefined) return null;
    const expected = macFor(body, secret);
    const given = Buffer.from(sig, 'base64url');
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
    const parsed = attributionSchema.safeParse(JSON.parse(Buffer.from(body, 'base64url').toString('utf8')));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
