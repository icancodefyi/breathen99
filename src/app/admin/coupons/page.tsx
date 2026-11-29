import styles from '@/components/admin/admin.module.css';
import { CouponForm, CouponToggle } from '@/components/admin/CouponAdmin';
import { requireAdminPage } from '@/server/services/admin-auth';
import { listCouponsWithStatus } from '@/server/services/coupons';

export const dynamic = 'force-dynamic';

const when = (d?: Date | null) =>
  d ? d.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium' }) : 'Never';

export default async function AdminCouponsPage() {
  await requireAdminPage();
  const coupons = await listCouponsWithStatus();

  return (
    <main className={styles.main}>
      <h1 className={styles.h1}>Coupons</h1>

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>New coupon</h2>
        <CouponForm />
        <p className={styles.muted} style={{ marginTop: 12 }}>
          Coupons apply to the pack price before delivery is added (delivery is always free). Codes are not
          case-sensitive.
        </p>
      </section>

      <section className={styles.tableWrap} aria-label="Coupon list">
        {coupons.length === 0 ? (
          <div className={styles.empty}>No coupons yet.</div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Code</th>
                <th>Discount</th>
                <th>Used</th>
                <th>Expires</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => {
                return (
                  <tr key={c.code}>
                    <td>
                      <strong>{c.code}</strong>
                    </td>
                    <td>{c.discountPct}%</td>
                    <td>
                      {c.usedCount}
                      {c.usageLimit != null ? ` / ${c.usageLimit}` : ''}
                    </td>
                    <td className={styles.muted}>{when(c.expiresAt)}</td>
                    <td>
                      <span className={`${styles.badge} ${c.status === 'Active' ? styles.paid : styles.created}`}>
                        {c.status}
                      </span>
                    </td>
                    <td>
                      <CouponToggle code={c.code} active={c.active} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
