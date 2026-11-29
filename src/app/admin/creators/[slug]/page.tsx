import Link from 'next/link';
import { notFound } from 'next/navigation';
import styles from '@/components/admin/admin.module.css';
import PageHead from '@/components/admin/PageHead';
import { CreatorEditForm, LinkBuilder } from '@/components/admin/CreatorAdmin';
import { day, inr, pct, sourceLabel, when } from '@/components/admin/format';
import { creatorSlugParamSchema } from '@/lib/validation/admin';
import { publicEnv } from '@/lib/env';
import { requireAdminPage } from '@/server/services/admin-auth';
import { getCreatorDetail } from '@/server/services/creators';
import { orderRef } from '@/server/emails/templates';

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
    <main className={styles.main}>
      <Link href="/admin/creators" className={styles.back}>
        ← All creators
      </Link>
      <PageHead
        eyebrow="Creator"
        title={c.name}
        lede={
          <>
            {c.handle ? `@${c.handle} · ` : ''}/c/{c.slug} ·{' '}
            <span className={`${styles.badge} ${c.active ? styles.active : styles.off}`}>
              {c.active ? 'Link live' : 'Link off'}
            </span>
          </>
        }
      />

      <div className={styles.tiles}>
        <Tile label="Link visits" value={String(stats.visits)} />
        <Tile label="Paid orders" value={String(stats.orders)} />
        <Tile label="Conversion" value={stats.visits > 0 ? pct(conversion) : '—'} />
        <Tile label="Revenue" value={inr(stats.revenue)} />
        <Tile label="Cans sold" value={String(stats.cans)} />
        <Tile label="Coupon uses" value={String(coupon?.usedCount ?? 0)} />
      </div>

      <div className={styles.split}>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Link for stories and bio</h2>
          <p className={styles.muted} style={{ marginBottom: 12 }}>
            Opening this link records a visit under the UTM tags you choose, applies the coupon, and opens checkout.
          </p>
          <LinkBuilder siteUrl={publicEnv.NEXT_PUBLIC_SITE_URL} slug={c.slug} />
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Creator details</h2>
          <CreatorEditForm slug={c.slug} name={c.name} handle={c.handle} active={c.active} />
          <dl className={styles.dl} style={{ marginTop: 16 }}>
            <dt>Link name</dt>
            <dd>/c/{c.slug}</dd>
            <dt>Added</dt>
            <dd>{day(c.createdAt)}</dd>
          </dl>
        </section>
      </div>

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>Coupon</h2>
        <dl className={styles.dl}>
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
              className={`${styles.badge} ${styles[couponState === 'Used up' ? 'usedup' : (couponState.toLowerCase() as 'active')]}`}
            >
              {couponState}
            </span>
          </dd>
        </dl>
        {coupon && (
          <p style={{ marginTop: 16 }}>
            <Link className={`${styles.btn} ${styles.btnGhost}`} href={`/admin/coupons/${coupon.code}`}>
              Edit coupon
            </Link>
          </p>
        )}
      </section>

      <h2 className={styles.sectionLabel}>Visits and sales by UTM source</h2>
      <div className={styles.tableWrap}>
        {bySource.length === 0 ? (
          <div className={styles.empty}>No visits yet. Share the link to start tracking.</div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>utm_source</th>
                <th className={styles.num}>Visits</th>
                <th className={styles.num}>Paid orders</th>
                <th className={styles.num}>Conversion</th>
                <th className={styles.num}>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {bySource.map((s) => (
                <tr key={sourceLabel(s.source)}>
                  <td>{s.source ?? <span className={styles.muted}>(none)</span>}</td>
                  <td className={styles.num}>{s.visits}</td>
                  <td className={styles.num}>{s.orders}</td>
                  <td className={styles.num}>{s.visits > 0 ? pct(s.orders / s.visits) : '—'}</td>
                  <td className={styles.num}>{inr(s.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {byCampaign.length > 0 && (
        <>
          <h2 className={styles.sectionLabel}>Visits by campaign</h2>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>utm_campaign</th>
                  <th className={styles.num}>Visits</th>
                </tr>
              </thead>
              <tbody>
                {byCampaign.map((r) => (
                  <tr key={sourceLabel(r.campaign)}>
                    <td>{r.campaign ?? <span className={styles.muted}>(none)</span>}</td>
                    <td className={styles.num}>{r.visits}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <h2 className={styles.sectionLabel}>Orders from this creator</h2>
      <div className={styles.tableWrap}>
        {recentOrders.length === 0 ? (
          <div className={styles.empty}>No orders yet.</div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Order</th>
                <th>Date</th>
                <th>Customer</th>
                <th className={styles.num}>Qty</th>
                <th className={styles.num}>Total</th>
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
                  <td className={styles.muted}>{when(o.createdAt)}</td>
                  <td>{o.customerName}</td>
                  <td className={styles.num}>{o.qty}</td>
                  <td className={styles.num}>{inr(o.total)}</td>
                  <td className={styles.muted}>{o.utmSource ?? '(none)'}</td>
                  <td>
                    <span className={`${styles.badge} ${styles[o.status as 'paid']}`}>{o.status}</span>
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

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.tile}>
      <div className={styles.tileLabel}>{label}</div>
      <div className={styles.tileValue}>{value}</div>
    </div>
  );
}
