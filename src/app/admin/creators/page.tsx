import Link from 'next/link';
import PageHead from '@/components/admin/PageHead';
import { CreatorForm } from '@/components/admin/CreatorAdmin';
import DeleteButton from '@/components/admin/DeleteButton';
import { inr, pct } from '@/components/admin/format';
import { requireAdminPage } from '@/server/services/admin-auth';
import { listCreators } from '@/server/services/creators';
import { seedCreatorPasswords } from '@/server/services/creator-auth';
import { BADGE, badgeTone } from '@/components/ui/Badge';

export const dynamic = 'force-dynamic';

export default async function AdminCreatorsPage() {
  await requireAdminPage();
  await seedCreatorPasswords();
  const creators = await listCreators();

  return (
    <main className="mx-auto max-w-[1240px] px-[clamp(20px,4vw,48px)] pb-[104px] pt-[clamp(32px,4.5vw,64px)]">
      <PageHead
        eyebrow="Partners"
        title="Creators"
        lede="Each creator gets a link for stories and bios, and a coupon that is applied when people open it."
      />

      <section className="mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]">
        <h2 className="mb-5 mt-0 text-h3 font-medium tracking-[-0.025em] text-ink">Add a creator</h2>
        <CreatorForm />
        <p className="text-caption text-ink-3" style={{ marginTop: 12 }}>
          The link name becomes <code>/c/&lt;name&gt;</code>. It cannot be changed later, so pick it carefully.
        </p>
      </section>

      <div className="overflow-x-auto rounded-(--radius-card) bg-surface">
        {creators.length === 0 ? (
          <div className="px-6 py-16 text-center text-ink-3">No creators yet.</div>
        ) : (
          <table className="w-full border-collapse text-[0.92rem] tabular-nums [&_th]:whitespace-nowrap [&_th]:px-6 [&_th]:pb-3.5 [&_th]:pt-5 [&_th]:text-left [&_th]:text-eyebrow [&_th]:font-medium [&_th]:uppercase [&_th]:tracking-[0.14em] [&_th]:text-ink-3 [&_td]:border-t [&_td]:border-line [&_td]:px-6 [&_td]:py-[18px] [&_td]:align-top [&_a]:font-medium [&_a]:text-ink [&_a]:no-underline [&_a]:border-b [&_a]:border-line-strong [&_a]:transition-colors [&_a]:duration-300 hover:[&_a]:text-red">
            <thead>
              <tr>
                <th>Creator</th>
                <th>Link</th>
                <th>Coupon</th>
                <th className="text-right">Visits</th>
                <th className="text-right">Paid orders</th>
                <th className="text-right">Buy rate</th>
                <th className="text-right">Revenue</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {creators.map((c) => (
                <tr key={c.slug}>
                  <td>
                    <Link href={`/admin/creators/${c.slug}`}>{c.name}</Link>
                    {c.handle && <div className="text-caption text-ink-3">@{c.handle}</div>}
                  </td>
                  <td className="text-caption text-ink-3">/c/{c.slug}</td>
                  <td>
                    <strong>{c.couponCode}</strong>
                    <div className="text-caption text-ink-3">
                      {c.discountLabel} · {c.usedCount} used
                    </div>
                  </td>
                  <td className="text-right">{c.visits}</td>
                  <td className="text-right">{c.orders}</td>
                  <td className="text-right">{c.visits > 0 ? pct(c.orders / c.visits) : '—'}</td>
                  <td className="text-right">{inr(c.revenue)}</td>
                  <td>
                    <span className={`${BADGE} ${badgeTone(c.active ? 'active' : 'off')}`}>
                      {c.active ? 'Live' : 'Off'}
                    </span>
                    {c.couponStatus !== 'Active' && (
                      <div className="text-caption text-ink-3" style={{ marginTop: 4 }}>
                        Coupon: {c.couponStatus}
                      </div>
                    )}
                    <div style={{ marginTop: 8 }}>
                      <DeleteButton url={`/api/admin/creators/${c.slug}`} what={`creator ${c.name}`} />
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
