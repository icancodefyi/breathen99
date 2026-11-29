import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageHead from '@/components/admin/PageHead';
import { CreatorEditForm, LinkBuilder } from '@/components/admin/CreatorAdmin';
import { day, inr, pct, sourceLabel, when } from '@/components/admin/format';
import { creatorSlugParamSchema } from '@/lib/validation/admin';
import { publicEnv } from '@/lib/env';
import { Stat } from '@/components/ui/Surface';
import { requireAdminPage } from '@/server/services/admin-auth';
import { getCreatorDetail } from '@/server/services/creators';
import { orderRef } from '@/server/emails/templates';
import { BADGE, badgeTone } from '@/components/ui/Badge';

export const dynamic = 'force-dynamic';

export default async function AdminCreatorPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdminPage();
  const { slug } = await params;
  if (!creatorSlugParamSchema.safeParse(slug).success) notFound();

  const detail = await getCreatorDetail(slug);
  if (!detail) notFound();
  const {
    creator: c,
    coupon,
    couponStatus: couponState,
    stats,
    conversion,
    bySource,
    byCampaign,
    recentOrders,
  } = detail;

  return (
    <main className="mx-auto max-w-[1240px] px-[clamp(20px,4vw,48px)] pb-[104px] pt-[clamp(32px,4.5vw,64px)]">
      <Link
        href="/admin/creators"
        className="mb-[22px] inline-block text-small text-ink-3 no-underline transition-colors duration-300 hover:text-ink"
      >
        ← All creators
      </Link>
      <PageHead
        eyebrow="Creator"
        title={c.name}
        lede={
          <>
            {c.handle ? `@${c.handle} · ` : ''}/c/{c.slug} ·{' '}
            <span className={`${BADGE} ${badgeTone(c.active ? 'active' : 'off')}`}>
              {c.active ? 'Link live' : 'Link off'}
            </span>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3">
        <Stat label="Link visits" value={String(stats.visits)} />
        <Stat label="Paid orders" value={String(stats.orders)} />
        <Stat label="Conversion" value={stats.visits > 0 ? pct(conversion) : '—'} />
        <Stat label="Revenue" value={inr(stats.revenue)} />
        <Stat label="Cans sold" value={String(stats.cans)} />
        <Stat label="Coupon uses" value={String(coupon?.usedCount ?? 0)} />
      </div>

      <div className="grid items-start gap-4 grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] max-[860px]:grid-cols-1 [&>.card]:mb-0">
        <section className="mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]">
          <h2 className="mb-5 mt-0 text-h3 font-medium tracking-[-0.025em] text-ink">Link for stories and bio</h2>
          <p className="text-caption text-ink-3" style={{ marginBottom: 12 }}>
            Opening this link records a visit under the UTM tags you choose, applies the coupon, and opens checkout.
          </p>
          <LinkBuilder siteUrl={publicEnv.NEXT_PUBLIC_SITE_URL} slug={c.slug} />
        </section>

        <section className="mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]">
          <h2 className="mb-5 mt-0 text-h3 font-medium tracking-[-0.025em] text-ink">Creator details</h2>
          <CreatorEditForm slug={c.slug} name={c.name} handle={c.handle} active={c.active} />
          <dl
            className="m-0 grid grid-cols-[150px_1fr] gap-x-4 gap-y-3 text-body [&_dt]:font-normal [&_dt]:text-ink-3 [&_dd]:m-0 [&_dd]:break-words"
            style={{ marginTop: 16 }}
          >
            <dt>Link name</dt>
            <dd>/c/{c.slug}</dd>
            <dt>Added</dt>
            <dd>{day(c.createdAt)}</dd>
          </dl>
        </section>
      </div>

      <section className="mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]">
        <h2 className="mb-5 mt-0 text-h3 font-medium tracking-[-0.025em] text-ink">Coupon</h2>
        <dl className="m-0 grid grid-cols-[150px_1fr] gap-x-4 gap-y-3 text-body [&_dt]:font-normal [&_dt]:text-ink-3 [&_dd]:m-0 [&_dd]:break-words">
          <dt>Code</dt>
          <dd>
            <strong>{c.couponCode}</strong>
          </dd>
          <dt>Discount</dt>
          <dd>{coupon ? `${coupon.discountPct}% off the pack price` : '—'}</dd>
          <dt>Used</dt>
          <dd>
            {coupon?.usedCount ?? 0}
            {coupon?.usageLimit != null ? ` of ${coupon.usageLimit}` : ''}
          </dd>
          <dt>Expires</dt>
          <dd>{coupon?.expiresAt ? day(coupon.expiresAt) : 'Never'}</dd>
          <dt>Status</dt>
          <dd>
            <span
              className={`${BADGE} ${badgeTone(couponState === 'Used up' ? 'usedup' : (couponState.toLowerCase() as 'active'))}`}
            >
              {couponState}
            </span>
          </dd>
        </dl>
        {coupon && (
          <p style={{ marginTop: 16 }}>
            <Link
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-line-strong bg-transparent text-ink hover:border-ink hover:bg-white`}
              href={`/admin/coupons/${coupon.code}`}
            >
              Edit coupon
            </Link>
          </p>
        )}
      </section>

      <h2 className="mb-4 mt-[clamp(36px,5vw,56px)] text-eyebrow font-medium uppercase text-ink-3">
        Visits and sales by UTM source
      </h2>
      <div className="overflow-x-auto rounded-(--radius-card) bg-surface">
        {bySource.length === 0 ? (
          <div className="px-6 py-16 text-center text-ink-3">No visits yet. Share the link to start tracking.</div>
        ) : (
          <table className="w-full border-collapse text-[0.92rem] tabular-nums [&_th]:whitespace-nowrap [&_th]:px-6 [&_th]:pb-3.5 [&_th]:pt-5 [&_th]:text-left [&_th]:text-eyebrow [&_th]:font-medium [&_th]:uppercase [&_th]:tracking-[0.14em] [&_th]:text-ink-3 [&_td]:border-t [&_td]:border-line [&_td]:px-6 [&_td]:py-[18px] [&_td]:align-top [&_a]:font-medium [&_a]:text-ink [&_a]:no-underline [&_a]:border-b [&_a]:border-line-strong [&_a]:transition-colors [&_a]:duration-300 hover:[&_a]:text-red">
            <thead>
              <tr>
                <th>utm_source</th>
                <th className="text-right">Visits</th>
                <th className="text-right">Paid orders</th>
                <th className="text-right">Conversion</th>
                <th className="text-right">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {bySource.map((s) => (
                <tr key={sourceLabel(s.source)}>
                  <td>{s.source ?? <span className="text-caption text-ink-3">(none)</span>}</td>
                  <td className="text-right">{s.visits}</td>
                  <td className="text-right">{s.orders}</td>
                  <td className="text-right">{s.visits > 0 ? pct(s.orders / s.visits) : '—'}</td>
                  <td className="text-right">{inr(s.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {byCampaign.length > 0 && (
        <>
          <h2 className="mb-4 mt-[clamp(36px,5vw,56px)] text-eyebrow font-medium uppercase text-ink-3">
            Visits by campaign
          </h2>
          <div className="overflow-x-auto rounded-(--radius-card) bg-surface">
            <table className="w-full border-collapse text-[0.92rem] tabular-nums [&_th]:whitespace-nowrap [&_th]:px-6 [&_th]:pb-3.5 [&_th]:pt-5 [&_th]:text-left [&_th]:text-eyebrow [&_th]:font-medium [&_th]:uppercase [&_th]:tracking-[0.14em] [&_th]:text-ink-3 [&_td]:border-t [&_td]:border-line [&_td]:px-6 [&_td]:py-[18px] [&_td]:align-top [&_a]:font-medium [&_a]:text-ink [&_a]:no-underline [&_a]:border-b [&_a]:border-line-strong [&_a]:transition-colors [&_a]:duration-300 hover:[&_a]:text-red">
              <thead>
                <tr>
                  <th>utm_campaign</th>
                  <th className="text-right">Visits</th>
                </tr>
              </thead>
              <tbody>
                {byCampaign.map((r) => (
                  <tr key={sourceLabel(r.campaign)}>
                    <td>{r.campaign ?? <span className="text-caption text-ink-3">(none)</span>}</td>
                    <td className="text-right">{r.visits}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <h2 className="mb-4 mt-[clamp(36px,5vw,56px)] text-eyebrow font-medium uppercase text-ink-3">
        Orders from this creator
      </h2>
      <div className="overflow-x-auto rounded-(--radius-card) bg-surface">
        {recentOrders.length === 0 ? (
          <div className="px-6 py-16 text-center text-ink-3">No orders yet.</div>
        ) : (
          <table className="w-full border-collapse text-[0.92rem] tabular-nums [&_th]:whitespace-nowrap [&_th]:px-6 [&_th]:pb-3.5 [&_th]:pt-5 [&_th]:text-left [&_th]:text-eyebrow [&_th]:font-medium [&_th]:uppercase [&_th]:tracking-[0.14em] [&_th]:text-ink-3 [&_td]:border-t [&_td]:border-line [&_td]:px-6 [&_td]:py-[18px] [&_td]:align-top [&_a]:font-medium [&_a]:text-ink [&_a]:no-underline [&_a]:border-b [&_a]:border-line-strong [&_a]:transition-colors [&_a]:duration-300 hover:[&_a]:text-red">
            <thead>
              <tr>
                <th>Order</th>
                <th>Date</th>
                <th>Customer</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Total</th>
                <th>Source</th>
                <th>Payment</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((o) => (
                <tr key={o.publicId}>
                  <td>
                    <Link href={`/admin/orders/${o.publicId}`}>{orderRef({ publicId: o.publicId })}</Link>
                  </td>
                  <td className="text-caption text-ink-3">{when(o.createdAt)}</td>
                  <td>{o.customerName}</td>
                  <td className="text-right">{o.qty}</td>
                  <td className="text-right">{inr(o.total)}</td>
                  <td className="text-caption text-ink-3">{o.utmSource ?? '(none)'}</td>
                  <td>
                    <span className={`${BADGE} ${badgeTone(o.status as 'paid')}`}>{o.status}</span>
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
