import Link from 'next/link';
import { couponDiscountLabel, fixedPricesLabel, packOffersLabel } from '@/lib/pricing';
import { notFound } from 'next/navigation';
import PageHead from '@/components/admin/PageHead';
import { CouponEditForm, CouponToggle } from '@/components/admin/CouponAdmin';
import DeleteButton from '@/components/admin/DeleteButton';
import { day, when } from '@/components/admin/format';
import { couponCodeParamSchema } from '@/lib/validation/admin';
import { couponPackLabel } from '@/lib/coupon-pack';
import { requireAdminPage } from '@/server/services/admin-auth';
import { getCouponWithStatus } from '@/server/services/coupons';
import { BADGE, badgeTone } from '@/components/ui/Badge';

export const dynamic = 'force-dynamic';

const ist = (d?: Date | null) => (d ? d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) : null);

export default async function AdminCouponPage({ params }: { params: Promise<{ code: string }> }) {
  await requireAdminPage();
  const { code: raw } = await params;
  const code = raw.toUpperCase();
  if (!couponCodeParamSchema.safeParse(code).success) notFound();

  const c = await getCouponWithStatus(code);
  if (!c) notFound();
  const status = c.status;

  return (
    <main className="mx-auto max-w-[1240px] px-[clamp(20px,4vw,48px)] pb-[104px] pt-[clamp(32px,4.5vw,64px)]">
      <Link
        href="/admin/coupons"
        className="mb-[22px] inline-block text-small text-ink-3 no-underline transition-colors duration-300 hover:text-ink"
      >
        ← All coupons
      </Link>
      <PageHead
        eyebrow="Coupon"
        title={c.name || c.code}
        lede={
          <>
            <strong>{c.code}</strong> ·{' '}
            <span
              className={`${BADGE} ${badgeTone(status === 'Used up' ? 'usedup' : (status.toLowerCase() as 'active'))}`}
            >
              {status}
            </span>{' '}
            · Created {day(c.createdAt)}
          </>
        }
      />

      <div className="grid items-start gap-4 grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] max-[860px]:grid-cols-1 [&>.card]:mb-0">
        <section className="mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]">
          <h2 className="mb-5 mt-0 text-h3 font-medium tracking-[-0.025em] text-ink">Edit coupon</h2>
          <CouponEditForm
            coupon={{
              code: c.code,
              name: c.name || c.code,
              discountType: c.discountType === 'flat' || c.discountType === 'fixed' ? c.discountType : 'percent',
              discountPct: c.discountPct,
              discountRupees: c.discountRupees ?? null,
              fixedPrices: c.fixedPrices ?? [],
              packOffers: c.packOffers ?? [],
              packQty: c.packQty ?? null,
              usageLimit: c.usageLimit ?? null,
              expiresOn: ist(c.expiresAt),
              active: c.active,
            }}
          />
          <p className="text-caption text-ink-3" style={{ marginTop: 8 }}>
            The code cannot be changed, because past orders keep a record of it. Leave expiry blank for no end date.
          </p>
        </section>

        <section className="mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]">
          <h2 className="mb-5 mt-0 text-h3 font-medium tracking-[-0.025em] text-ink">Usage</h2>
          <dl className="m-0 grid grid-cols-[150px_1fr] gap-x-4 gap-y-3 text-body [&_dt]:font-normal [&_dt]:text-ink-3 [&_dd]:m-0 [&_dd]:break-words">
            <dt>Times used</dt>
            <dd>
              {c.usedCount}
              {c.usageLimit != null ? ` of ${c.usageLimit}` : ' (no limit)'}
            </dd>
            <dt>Discount</dt>
            <dd>
              {c.discountType === 'fixed'
                ? fixedPricesLabel(c.fixedPrices ?? [])
                : c.packOffers?.length
                  ? packOffersLabel(c.packOffers)
                  : couponDiscountLabel(c.discountPct, c.discountType === 'flat' ? (c.discountRupees ?? 0) : 0)}
            </dd>
            <dt>Works on</dt>
            <dd>{c.creatorSlug ? 'All packs' : couponPackLabel(c.packQty)}</dd>
            <dt>Expires</dt>
            <dd>{c.expiresAt ? when(c.expiresAt) : 'Never'}</dd>
            <dt>Type</dt>
            <dd>
              {c.creatorSlug ? (
                <Link href={`/admin/creators/${c.creatorSlug}`}>Creator: {c.creatorSlug}</Link>
              ) : (
                'General'
              )}
            </dd>
          </dl>
          <p style={{ marginTop: 16 }} className="flex flex-wrap gap-2">
            <CouponToggle code={c.code} active={c.active} />
            <DeleteButton
              url={`/api/admin/coupons/${encodeURIComponent(c.code)}`}
              what={`coupon ${c.code}`}
              redirectTo="/admin/coupons"
            />
          </p>
        </section>
      </div>
    </main>
  );
}
