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

export function encodeAttribution(a: Attribution): string {
  return encodeURIComponent(JSON.stringify(a));
}

/** Reads the cookie back. Anything malformed is treated as no attribution. */
export function decodeAttribution(raw: string | undefined): Attribution | null {
  if (!raw) return null;
  try {
    const parsed = attributionSchema.safeParse(JSON.parse(decodeURIComponent(raw)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
