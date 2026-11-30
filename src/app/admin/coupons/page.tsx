import Link from 'next/link';
import { couponDiscountLabel, fixedPricesLabel, packOffersLabel } from '@/lib/pricing';
import PageHead from '@/components/admin/PageHead';
import { CouponForm, CouponToggle } from '@/components/admin/CouponAdmin';
import DeleteButton from '@/components/admin/DeleteButton';
import { day } from '@/components/admin/format';
import { requireAdminPage } from '@/server/services/admin-auth';
import { listCouponsWithStatus } from '@/server/services/coupons';
import { BADGE, badgeTone } from '@/components/ui/Badge';
import { couponPackLabel } from '@/lib/coupon-pack';

export const dynamic = 'force-dynamic';

export default async function AdminCouponsPage() {
  await requireAdminPage();
  const coupons = await listCouponsWithStatus();

  return (
    <main className="mx-auto max-w-[1240px] px-[clamp(20px,4vw,48px)] pb-[104px] pt-[clamp(32px,4.5vw,64px)]">
      <PageHead
        eyebrow="Offers"
        title="Coupons"
        lede="General coupons for sales and offers. Creator coupons are managed from each creator's page."
      />

      <section className="mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]">
        <h2 className="mb-5 mt-0 text-h3 font-medium tracking-[-0.025em] text-ink">New coupon</h2>
        <CouponForm />
        <p className="text-caption text-ink-3" style={{ marginTop: 12 }}>
          The discount applies to the pack price before delivery (delivery is always free). Codes are not
          case-sensitive.
        </p>
      </section>

      <div className="overflow-x-auto rounded-(--radius-card) bg-surface">
        {coupons.length === 0 ? (
          <div className="px-6 py-16 text-center text-ink-3">No coupons yet.</div>
        ) : (
          <table className="w-full border-collapse text-[0.92rem] tabular-nums [&_th]:whitespace-nowrap [&_th]:px-6 [&_th]:pb-3.5 [&_th]:pt-5 [&_th]:text-left [&_th]:text-eyebrow [&_th]:font-medium [&_th]:uppercase [&_th]:tracking-[0.14em] [&_th]:text-ink-3 [&_td]:border-t [&_td]:border-line [&_td]:px-6 [&_td]:py-[18px] [&_td]:align-top [&_a]:font-medium [&_a]:text-ink [&_a]:no-underline [&_a]:border-b [&_a]:border-line-strong [&_a]:transition-colors [&_a]:duration-300 hover:[&_a]:text-red">
            <thead>
              <tr>
                <th>Name</th>
                <th>Code</th>
                <th>Type</th>
                <th>Discount</th>
                <th className="text-right">Used</th>
                <th>Expires</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.code}>
                  <td>
                    <Link href={`/admin/coupons/${c.code}`}>{c.name || c.code}</Link>
                  </td>
                  <td>
                    <strong>{c.code}</strong>
                  </td>
                  <td>
                    {c.creatorSlug ? (
                      <Link href={`/admin/creators/${c.creatorSlug}`}>Creator: {c.creatorSlug}</Link>
                    ) : (
                      <span className="text-caption text-ink-3">General</span>
                    )}
                  </td>
                  <td>
                    {c.discountType === 'fixed'
                      ? fixedPricesLabel(c.fixedPrices ?? [])
                      : c.packOffers?.length
                        ? packOffersLabel(c.packOffers)
                        : couponDiscountLabel(c.discountPct, c.discountType === 'flat' ? (c.discountRupees ?? 0) : 0)}
                    {!c.creatorSlug && <div className="text-caption text-ink-3">{couponPackLabel(c.packQty)}</div>}
                  </td>
                  <td className="text-right">
                    {c.usedCount}
                    {c.usageLimit != null ? ` / ${c.usageLimit}` : ''}
                  </td>
                  <td className="text-caption text-ink-3">{c.expiresAt ? day(c.expiresAt) : 'Never'}</td>
                  <td>
                    <span className={`${BADGE} ${badgeTone(statusClass(c.status))}`}>{c.status}</span>
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-2">
                      <CouponToggle code={c.code} active={c.active} />
                      <DeleteButton
                        url={`/api/admin/coupons/${encodeURIComponent(c.code)}`}
                        what={`coupon ${c.code}`}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}

function statusClass(status: string) {
  return status === 'Used up' ? 'usedup' : status.toLowerCase();
}
