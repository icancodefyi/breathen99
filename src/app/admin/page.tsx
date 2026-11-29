import Link from 'next/link';
import styles from '@/components/admin/admin.module.css';
import PageHead from '@/components/admin/PageHead';
import { inr, pct, sourceLabel } from '@/components/admin/format';
import SyncPaymentsButton from '@/components/admin/SyncPaymentsButton';
import { requireAdminPage } from '@/server/services/admin-auth';
import { overview } from '@/server/services/admin-overview';
import { listCreators } from '@/server/services/creators';
import { getSetupStatus } from '@/server/services/setup-status';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  await requireAdminPage();
  const [o, creators] = await Promise.all([overview(), listCreators()]);
  const todo = getSetupStatus().filter((x) => !x.ok);
  const topCreators = [...creators].sort((a, b) => b.revenue - a.revenue || b.visits - a.visits).slice(0, 5);

  return (
    <main className={styles.main}>
      <PageHead eyebrow="Dashboard" title="Overview" lede="Sales, creator links and where paid orders come from.">
        <Link className={styles.btn} href="/admin/creators">
          New creator
        </Link>
        <Link className={styles.btnGhost} href="/admin/coupons">
          Coupons
        </Link>
        <SyncPaymentsButton />
      </PageHead>

      {todo.length > 0 && (
        <section className={styles.setup} aria-label="Setup needed">
          <h2 className={styles.cardTitle}>Setup needed</h2>
          <ul>
            {todo.map((t) => (
              <li key={t.key}>
                <strong>{t.label}</strong> <span className={`${styles.badge} ${styles[t.level]}`}>{t.level}</span>
                <div className={styles.muted}>
                  <code>{t.key}</code> — {t.hint}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className={styles.tiles}>
        <Tile label="Revenue" value={inr(o.revenue)} dark />
        <Tile label="Paid orders" value={String(o.paidOrders)} />
        <Tile label="Average order" value={inr(o.averageOrder)} />
        <Tile label="Cans sold" value={String(o.cans)} />
        <Tile label="To ship" value={String(o.toShip)} accent={o.toShip > 0} />
        <Tile label="Orders, last 7 days" value={String(o.last7Orders)} />
        <Tile label="Creator link visits" value={String(o.visits)} />
      </div>

      <h2 className={styles.sectionLabel}>Where orders come from</h2>
      <div className={styles.tableWrap}>
        {o.sources.length === 0 ? (
          <div className={styles.empty}>No creator-link visits or orders yet.</div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Source (utm_source)</th>
                <th className={styles.num}>Visits</th>
                <th className={styles.num}>Paid orders</th>
                <th className={styles.num}>Conversion</th>
                <th className={styles.num}>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {o.sources.map((s) => (
                <tr key={sourceLabel(s.source)}>
                  <td>
                    {s.source ? (
                      <Link href={`/admin/orders?source=${encodeURIComponent(s.source)}`}>{s.source}</Link>
                    ) : (
                      <span className={styles.muted}>(none)</span>
                    )}
                  </td>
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

      <h2 className={styles.sectionLabel}>Top creators</h2>
      <div className={styles.tableWrap}>
        {topCreators.length === 0 ? (
          <div className={styles.empty}>
            No creators yet. <Link href="/admin/creators">Add one</Link>.
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Creator</th>
                <th className={styles.num}>Visits</th>
                <th className={styles.num}>Paid orders</th>
                <th className={styles.num}>Conversion</th>
                <th className={styles.num}>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {topCreators.map((c) => (
                <tr key={c.slug}>
                  <td>
                    <Link href={`/admin/creators/${c.slug}`}>{c.name}</Link>
                    <div className={styles.muted}>/c/{c.slug}</div>
                  </td>
                  <td className={styles.num}>{c.visits}</td>
                  <td className={styles.num}>{c.orders}</td>
                  <td className={styles.num}>{c.visits > 0 ? pct(c.orders / c.visits) : '—'}</td>
                  <td className={styles.num}>{inr(c.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}

function Tile({ label, value, accent, dark }: { label: string; value: string; accent?: boolean; dark?: boolean }) {
  return (
    <div className={`${styles.tile} ${dark ? styles.tileDark : ''}`}>
      <div className={styles.tileLabel}>{label}</div>
      <div className={styles.tileValue} style={accent ? { color: 'var(--c-red)' } : undefined}>
        {value}
      </div>
    </div>
  );
}
