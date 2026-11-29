import Link from 'next/link';
import PageHead from '@/components/admin/PageHead';
import { inr, pct, sourceLabel } from '@/components/admin/format';
import SyncPaymentsButton from '@/components/admin/SyncPaymentsButton';
import { Stat } from '@/components/ui/Surface';
import { requireAdminPage } from '@/server/services/admin-auth';
import { overview } from '@/server/services/admin-overview';
import { listCreators } from '@/server/services/creators';
import { getSetupStatus } from '@/server/services/setup-status';
import { BADGE, badgeTone } from '@/components/ui/Badge';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  await requireAdminPage();
  const [o, creators] = await Promise.all([overview(), listCreators()]);
  const todo = getSetupStatus().filter((x) => !x.ok);
  const topCreators = [...creators].sort((a, b) => b.revenue - a.revenue || b.visits - a.visits).slice(0, 5);

  return (
    <main className="mx-auto max-w-[1240px] px-[clamp(20px,4vw,48px)] pb-[104px] pt-[clamp(32px,4.5vw,64px)]">
      <PageHead eyebrow="Dashboard" title="Overview" lede="Sales, creator links and where paid orders come from.">
        <Link
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-ink bg-ink text-white hover:bg-ink-hover"
          href="/admin/creators"
        >
          New creator
        </Link>
        <Link
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-line-strong bg-transparent text-ink hover:border-ink hover:bg-white"
          href="/admin/coupons"
        >
          Coupons
        </Link>
        <SyncPaymentsButton />
      </PageHead>

      {todo.length > 0 && (
        <section
          className="mb-4 rounded-(--radius-card) bg-warning-bg p-[clamp(20px,3vw,28px)] [&_ul]:m-0 [&_ul]:grid [&_ul]:list-none [&_ul]:gap-3.5 [&_ul]:p-0 [&_code]:rounded-md [&_code]:bg-white [&_code]:px-1.5 [&_code]:py-px [&_code]:text-[0.8rem]"
          aria-label="Setup needed"
        >
          <h2 className="mb-5 mt-0 text-h3 font-medium tracking-[-0.025em] text-ink">Setup needed</h2>
          <ul>
            {todo.map((t) => (
              <li key={t.key}>
                <strong>{t.label}</strong> <span className={`${BADGE} ${badgeTone(t.level)}`}>{t.level}</span>
                <div className="text-caption text-ink-3">
                  <code>{t.key}</code> — {t.hint}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3">
        <Stat label="Revenue" value={inr(o.revenue)} tone="dark" />
        <Stat label="Paid orders" value={String(o.paidOrders)} />
        <Stat label="Average order" value={inr(o.averageOrder)} />
        <Stat label="Cans sold" value={String(o.cans)} />
        <Stat label="To ship" value={String(o.toShip)} accent={o.toShip > 0} />
        <Stat label="Orders, last 7 days" value={String(o.last7Orders)} />
        <Stat label="Creator link visits" value={String(o.visits)} />
      </div>

      <h2 className="mb-4 mt-[clamp(36px,5vw,56px)] text-eyebrow font-medium uppercase text-ink-3">
        Where orders come from
      </h2>
      <div className="overflow-x-auto rounded-(--radius-card) bg-surface">
        {o.sources.length === 0 ? (
          <div className="px-6 py-16 text-center text-ink-3">No creator-link visits or orders yet.</div>
        ) : (
          <table className="w-full border-collapse text-[0.92rem] tabular-nums [&_th]:whitespace-nowrap [&_th]:px-6 [&_th]:pb-3.5 [&_th]:pt-5 [&_th]:text-left [&_th]:text-eyebrow [&_th]:font-medium [&_th]:uppercase [&_th]:tracking-[0.14em] [&_th]:text-ink-3 [&_td]:border-t [&_td]:border-line [&_td]:px-6 [&_td]:py-[18px] [&_td]:align-top [&_a]:font-medium [&_a]:text-ink [&_a]:no-underline [&_a]:border-b [&_a]:border-line-strong [&_a]:transition-colors [&_a]:duration-300 hover:[&_a]:text-red">
            <thead>
              <tr>
                <th>Source (utm_source)</th>
                <th className="text-right">Visits</th>
                <th className="text-right">Paid orders</th>
                <th className="text-right">Conversion</th>
                <th className="text-right">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {o.sources.map((s) => (
                <tr key={sourceLabel(s.source)}>
                  <td>
                    {s.source ? (
                      <Link href={`/admin/orders?source=${encodeURIComponent(s.source)}`}>{s.source}</Link>
                    ) : (
                      <span className="text-caption text-ink-3">(none)</span>
                    )}
                  </td>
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

      <h2 className="mb-4 mt-[clamp(36px,5vw,56px)] text-eyebrow font-medium uppercase text-ink-3">Top creators</h2>
      <div className="overflow-x-auto rounded-(--radius-card) bg-surface">
        {topCreators.length === 0 ? (
          <div className="px-6 py-16 text-center text-ink-3">
            No creators yet. <Link href="/admin/creators">Add one</Link>.
          </div>
        ) : (
          <table className="w-full border-collapse text-[0.92rem] tabular-nums [&_th]:whitespace-nowrap [&_th]:px-6 [&_th]:pb-3.5 [&_th]:pt-5 [&_th]:text-left [&_th]:text-eyebrow [&_th]:font-medium [&_th]:uppercase [&_th]:tracking-[0.14em] [&_th]:text-ink-3 [&_td]:border-t [&_td]:border-line [&_td]:px-6 [&_td]:py-[18px] [&_td]:align-top [&_a]:font-medium [&_a]:text-ink [&_a]:no-underline [&_a]:border-b [&_a]:border-line-strong [&_a]:transition-colors [&_a]:duration-300 hover:[&_a]:text-red">
            <thead>
              <tr>
                <th>Creator</th>
                <th className="text-right">Visits</th>
                <th className="text-right">Paid orders</th>
                <th className="text-right">Conversion</th>
                <th className="text-right">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {topCreators.map((c) => (
                <tr key={c.slug}>
                  <td>
                    <Link href={`/admin/creators/${c.slug}`}>{c.name}</Link>
                    <div className="text-caption text-ink-3">/c/{c.slug}</div>
                  </td>
                  <td className="text-right">{c.visits}</td>
                  <td className="text-right">{c.orders}</td>
                  <td className="text-right">{c.visits > 0 ? pct(c.orders / c.visits) : '—'}</td>
                  <td className="text-right">{inr(c.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
