import { CopyBox } from '@/components/admin/CreatorAdmin';
import LogoutButton from './CreatorLogoutButton';
import { day, inr, pct, when } from '@/components/admin/format';
import { BADGE, badgeTone } from '@/components/ui/Badge';
import { Stat } from '@/components/ui/Surface';
import type { CreatorDashboard as Data } from '@/server/services/creators';

const CARD = 'mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]';
const HEADING = 'mb-4 mt-[clamp(32px,5vw,48px)] text-eyebrow font-medium uppercase text-ink-3';
const TABLE =
  'w-full border-collapse text-[0.92rem] tabular-nums [&_th]:px-[clamp(12px,3vw,20px)] [&_th]:pb-3.5 [&_th]:pt-5 [&_th]:text-left [&_th]:text-eyebrow [&_th]:font-medium [&_th]:uppercase [&_th]:tracking-[0.08em] [&_th]:text-ink-3 [&_td]:border-t [&_td]:border-line [&_td]:px-[clamp(12px,3vw,20px)] [&_td]:py-4';

/** A creator's own numbers. Read only. */
export default function CreatorDashboard({ data, siteUrl }: { data: Data; siteUrl: string }) {
  const { stats, coupon } = data;
  return (
    <main className="mx-auto max-w-[960px] px-[clamp(20px,4vw,48px)] pb-[104px] pt-[clamp(28px,4vw,56px)]">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 text-[clamp(1.8rem,4vw,2.6rem)] font-medium tracking-[-0.035em] text-ink">
          Hi, {data.name}
        </h1>
        <LogoutButton />
      </div>

      <div className="mb-4 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
        <Stat label="Link visits" value={String(stats.visits)} />
        <Stat label="Paid orders" value={String(stats.orders)} />
        <Stat label="Buy rate" value={stats.visits > 0 ? pct(data.conversion) : '—'} />
        <Stat label="Sales" value={inr(stats.revenue)} />
        <Stat label="Cans sold" value={String(stats.cans)} />
        <Stat label="Coupon uses" value={String(coupon?.uses ?? 0)} />
      </div>

      <section className={CARD}>
        <h2 className="mb-4 mt-0 text-h3 font-medium tracking-[-0.025em] text-ink">Your link</h2>
        <CopyBox url={`${siteUrl.replace(/\/$/, '')}/c/${data.slug}`} />
        {coupon && (
          <p className="mb-0 mt-5 text-body text-ink">
            Coupon <strong>{coupon.code}</strong> · {coupon.discount}{' '}
            <span className={`${BADGE} ${badgeTone(coupon.status === 'Used up' ? 'usedup' : coupon.status)}`}>
              {coupon.status}
            </span>
            <span className="mt-1.5 block text-small text-ink-3">
              Used {coupon.uses}
              {coupon.limit != null ? ` of ${coupon.limit}` : ''} times
              {coupon.expiresAt ? ` · Expires ${day(coupon.expiresAt)}` : ''}
            </span>
          </p>
        )}
      </section>

      <h2 className={HEADING}>Where your visitors came from</h2>
      <div className="overflow-x-auto rounded-(--radius-card) bg-surface">
        {data.bySource.length === 0 ? (
          <div className="px-6 py-12 text-center text-ink-3">No visits yet. Share your link to start.</div>
        ) : (
          <table className={TABLE}>
            <thead>
              <tr>
                <th>From</th>
                <th>Visits</th>
                <th>Orders</th>
                <th>Sales</th>
              </tr>
            </thead>
            <tbody>
              {data.bySource.map((s) => (
                <tr key={s.source ?? ''}>
                  <td>{s.source ?? 'Direct'}</td>
                  <td>{s.visits}</td>
                  <td>{s.orders}</td>
                  <td>{inr(s.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <h2 className={HEADING}>Recent sales</h2>
      <div className="overflow-x-auto rounded-(--radius-card) bg-surface">
        {data.sales.length === 0 ? (
          <div className="px-6 py-12 text-center text-ink-3">No sales yet.</div>
        ) : (
          <table className={TABLE}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Cans</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {data.sales.map((s, i) => (
                <tr key={i}>
                  <td>{when(s.date)}</td>
                  <td>{s.cans}</td>
                  <td>{inr(s.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  );
}
