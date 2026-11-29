import Link from 'next/link';
import styles from '@/components/admin/admin.module.css';
import PageHead from '@/components/admin/PageHead';
import { CouponForm, CouponToggle } from '@/components/admin/CouponAdmin';
import { day } from '@/components/admin/format';
import { requireAdminPage } from '@/server/services/admin-auth';
import { listCouponsWithStatus } from '@/server/services/coupons';

export const dynamic = 'force-dynamic';

export default async function AdminCouponsPage() {
  await requireAdminPage();
  const coupons = await listCouponsWithStatus();

  return (
    <main className={styles.main}>
      <PageHead
        eyebrow="Offers"
        title="Coupons"
        lede="General coupons for sales and offers. Creator coupons are managed from each creator's page."
      />

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>New coupon</h2>
        <CouponForm />
        <p className={styles.muted} style={{ marginTop: 12 }}>
          The discount applies to the pack price before delivery (delivery is always free). Codes are not
          case-sensitive.
        </p>
      </section>

      <div className={styles.tableWrap}>
        {coupons.length === 0 ? (
          <div className={styles.empty}>No coupons yet.</div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Code</th>
                <th>Type</th>
                <th>Discount</th>
                <th className={styles.num}>Used</th>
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
                      <span className={styles.muted}>General</span>
                    )}
                  </td>
                  <td>{c.discountPct}%</td>
                  <td className={styles.num}>
                    {c.usedCount}
                    {c.usageLimit != null ? ` / ${c.usageLimit}` : ''}
                  </td>
                  <td className={styles.muted}>{c.expiresAt ? day(c.expiresAt) : 'Never'}</td>
                  <td>
                    <span className={`${styles.badge} ${styles[statusClass(c.status)]}`}>{c.status}</span>
                  </td>
                  <td>
                    <CouponToggle code={c.code} active={c.active} />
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
