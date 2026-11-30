import { SITE_URL } from '@/lib/site-url';

const INTERNAL_HOST = /^(0\.0\.0\.0|127\.0\.0\.1|localhost)(:|$)/;

/**
 * The address a visitor sees, used for redirects. Behind a proxy (Hostinger) the request URL can be an
 * internal address such as 0.0.0.0:3000, so the configured site address comes first, then the forwarded host.
 */
export function publicOrigin(req: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return new URL(configured).origin;
  const host = (req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '').split(',')[0]?.trim();
  if (host && !INTERNAL_HOST.test(host)) {
    const proto = (req.headers.get('x-forwarded-proto') ?? 'https').split(',')[0]?.trim();
    return `${proto}://${host}`;
  }
  // The resolved site address. Never the request's own address, which behind a proxy can be 0.0.0.0.
  return new URL(SITE_URL).origin;
}
