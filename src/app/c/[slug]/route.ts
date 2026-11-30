import { NextResponse } from 'next/server';
import { ATTRIBUTION_COOKIE, ATTRIBUTION_MAX_AGE, encodeAttribution, utmFromParams } from '@/lib/attribution';
import { findValidCoupon } from '@/server/services/coupons';
import { findActiveCreator, recordVisit } from '@/server/services/creators';
import { publicOrigin } from '@/lib/public-origin';
import { getServerEnv } from '@/lib/env';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SLUG = /^[a-z0-9][a-z0-9-]{0,38}[a-z0-9]$/;

/**
 * A creator's link, e.g. /c/riya?utm_source=instagram&utm_medium=story.
 * Records the visit with its UTM tags, remembers the creator for the order, and opens checkout
 * with the creator's coupon applied. Links for unknown or switched-off creators just open checkout.
 */
function noStore(res: NextResponse) {
  res.headers.set('Cache-Control', 'no-store');
  return res;
}

export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug: rawSlug } = await ctx.params;
  const url = new URL(req.url);
  const slug = rawSlug.toLowerCase();
  const creator = SLUG.test(slug) ? await findActiveCreator(slug) : null;
  // Where the link leads: the checkout (default) or the homepage. Unknown links just open checkout.
  const dest = new URL(creator?.destination === 'home' ? '/' : '/checkout', publicOrigin(req));
  if (!creator) return noStore(NextResponse.redirect(dest, { status: 302 }));

  const utm = utmFromParams(url.searchParams);
  await recordVisit(creator.slug, utm);

  // The coupon is applied at checkout, so it only rides along on checkout links.
  const coupon = await findValidCoupon(creator.couponCode);
  if (coupon && creator.destination !== 'home') dest.searchParams.set('coupon', coupon.code);

  const res = noStore(NextResponse.redirect(dest, { status: 302 }));
  res.cookies.set(
    ATTRIBUTION_COOKIE,
    encodeAttribution({ creatorSlug: creator.slug, ...utm }, getServerEnv().ADMIN_SESSION_SECRET ?? ''),
    {
      httpOnly: true,
      sameSite: 'lax',
      secure: (process.env.NEXT_PUBLIC_SITE_URL ?? '').startsWith('https://'),
      path: '/',
      maxAge: ATTRIBUTION_MAX_AGE,
    },
  );
  return res;
}
