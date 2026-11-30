import { NextResponse } from 'next/server';
import { ATTRIBUTION_COOKIE, ATTRIBUTION_MAX_AGE, encodeAttribution } from '@/lib/attribution';
import { trackingSlugParamSchema } from '@/lib/validation/admin';
import { findActiveTrackingLink, recordTrackingVisit } from '@/server/services/tracking';
import { publicOrigin } from '@/lib/public-origin';
import { getServerEnv } from '@/lib/env';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * A tracking link, e.g. /t/k3x9m2qa. Records the click, remembers the link for the order, and sends the
 * visitor to the chosen page with its UTM tags kept in the address bar for other analytics tools.
 */
export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug: raw } = await ctx.params;
  const origin = publicOrigin(req);
  const slug = raw.toLowerCase();
  const link = trackingSlugParamSchema.safeParse(slug).success ? await findActiveTrackingLink(slug) : null;

  const res = NextResponse.redirect(new URL(link?.destination === 'checkout' ? '/checkout' : '/', origin), 302);
  res.headers.set('Cache-Control', 'no-store');
  if (!link) return res;

  await recordTrackingVisit(link.slug);
  const dest = new URL(link.destination === 'checkout' ? '/checkout' : '/', origin);
  if (link.utmSource) dest.searchParams.set('utm_source', link.utmSource);
  if (link.utmMedium) dest.searchParams.set('utm_medium', link.utmMedium);
  if (link.utmCampaign) dest.searchParams.set('utm_campaign', link.utmCampaign);

  const out = NextResponse.redirect(dest, 302);
  out.headers.set('Cache-Control', 'no-store');
  out.cookies.set(
    ATTRIBUTION_COOKIE,
    encodeAttribution(
      {
        creatorSlug: null,
        trackingSlug: link.slug,
        utmSource: link.utmSource,
        utmMedium: link.utmMedium,
        utmCampaign: link.utmCampaign,
      },
      getServerEnv().ADMIN_SESSION_SECRET ?? '',
    ),
    {
      httpOnly: true,
      sameSite: 'lax',
      secure: (process.env.NEXT_PUBLIC_SITE_URL ?? '').startsWith('https://'),
      path: '/',
      maxAge: ATTRIBUTION_MAX_AGE,
    },
  );
  return out;
}
