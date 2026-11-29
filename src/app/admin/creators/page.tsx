import Link from 'next/link';
import styles from '@/components/admin/admin.module.css';
import PageHead from '@/components/admin/PageHead';
import { CreatorForm } from '@/components/admin/CreatorAdmin';
import { inr, pct } from '@/components/admin/format';
import { requireAdminPage } from '@/server/services/admin-auth';
import { listCreators } from '@/server/services/creators';

export const dynamic = 'force-dynamic';

export default async function AdminCreatorsPage() {
  await requireAdminPage();
  const creators = await listCreators();

  return (
    <main className={styles.main}>
      <PageHead
        eyebrow="Partners"
        title="Creators"
        lede="Each creator gets a link for stories and bios, and a coupon that is applied when people open it."
      />

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>Add a creator</h2>
        <CreatorForm />
        <p className={styles.muted} style={{ marginTop: 12 }}>
          The link name becomes <code>/c/&lt;name&gt;</code>. It cannot be changed later, so pick it carefully.
        </p>
      </section>

      <div className={styles.tableWrap}>
        {creators.length === 0 ? (
          <div className={styles.empty}>No creators yet.</div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Creator</th>
                <th>Link</th>
                <th>Coupon</th>
                <th className={styles.num}>Visits</th>
                <th className={styles.num}>Paid orders</th>
                <th className={styles.num}>Conversion</th>
                <th className={styles.num}>Revenue</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {creators.map((c) => (
                <tr key={c.slug}>
                  <td>
                    <Link href={`/admin/creators/${c.slug}`}>{c.name}</Link>
                    {c.handle && <div className={styles.muted}>@{c.handle}</div>}
                  </td>
                  <td className={styles.muted}>/c/{c.slug}</td>
                  <td>
                    <strong>{c.couponCode}</strong>
                    <div className={styles.muted}>
                      {c.discountPct}% · {c.usedCount} used
                    </div>
                  </td>
                  <td className={styles.num}>{c.visits}</td>
                  <td className={styles.num}>{c.orders}</td>
                  <td className={styles.num}>{c.visits > 0 ? pct(c.orders / c.visits) : '—'}</td>
                  <td className={styles.num}>{inr(c.revenue)}</td>
                  <td>
                    <span className={`${styles.badge} ${c.active ? styles.active : styles.off}`}>
                      {c.active ? 'Live' : 'Off'}
                    </span>
                    {c.couponStatus !== 'Active' && (
                      <div className={styles.muted} style={{ marginTop: 4 }}>
                        Coupon: {c.couponStatus}
                      </div>
                    )}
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
