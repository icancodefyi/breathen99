import Link from 'next/link';
import SyncPaymentsButton from '@/components/admin/SyncPaymentsButton';
import PageHead from '@/components/admin/PageHead';
import { inr, when } from '@/components/admin/format';
import { orderFiltersSchema } from '@/lib/validation/admin';
import { requireAdminPage } from '@/server/services/admin-auth';
import { listOrders } from '@/server/services/admin-orders';
import { orderRef } from '@/server/emails/templates';
import { CONTROL } from '@/components/ui/controls';
import { SELECT } from '@/components/ui/controls';
import { BADGE, badgeTone } from '@/components/ui/Badge';

export const dynamic = 'force-dynamic';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminOrdersPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdminPage();

  const raw = await searchParams;
  const flat = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const parsed = orderFiltersSchema.safeParse(flat);
  const filters = parsed.success ? parsed.data : orderFiltersSchema.parse({});

  const { orders, total, pages } = await listOrders(filters);

  const qs = (over: Record<string, string | number>) => {
    const p = new URLSearchParams();
    if (filters.q) p.set('q', filters.q);
    if (filters.status !== 'paid') p.set('status', filters.status);
    if (filters.fulfilment !== 'all') p.set('fulfilment', filters.fulfilment);
    if (filters.source) p.set('source', filters.source);
    for (const [k, v] of Object.entries(over)) p.set(k, String(v));
    const s = p.toString();
    return s ? `?${s}` : '';
  };
  const exportQs = qs({}).replace(/([?&])page=\d+&?/, '$1');

  return (
    <main className="mx-auto max-w-[1240px] px-[clamp(20px,4vw,48px)] pb-[104px] pt-[clamp(32px,4.5vw,64px)]">
      <PageHead eyebrow="Sales" title="Orders" lede={`${total} order${total === 1 ? '' : 's'} match these filters.`}>
        <a
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-line-strong bg-transparent text-ink hover:border-ink hover:bg-white"
          href={`/api/admin/orders/export${exportQs}`}
        >
          Export CSV
        </a>
        <SyncPaymentsButton />
      </PageHead>

      <form method="get" action="/admin/orders" className="mb-5 flex flex-wrap items-end gap-3.5">
        <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
          Search
          <input
            className={CONTROL}
            name="q"
            defaultValue={filters.q ?? ''}
            placeholder="Name, phone, email, order ID"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
          Source
          <input
            className={CONTROL}
            name="source"
            defaultValue={filters.source ?? ''}
            placeholder="creator or where they came from"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
          Payment
          <select className={SELECT} name="status" defaultValue={filters.status}>
            <option value="paid">Paid</option>
            <option value="created">Awaiting payment</option>
            <option value="failed">Failed</option>
            <option value="all">All</option>
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
          Fulfilment
          <select className={SELECT} name="fulfilment" defaultValue={filters.fulfilment}>
            <option value="all">All</option>
            <option value="new">New (to ship)</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
        <button
          type="submit"
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-ink bg-ink text-white hover:bg-ink-hover"
        >
          Filter
        </button>
      </form>

      <div className="overflow-x-auto rounded-(--radius-card) bg-surface">
        {orders.length === 0 ? (
          <div className="px-6 py-16 text-center text-ink-3">No orders match these filters.</div>
        ) : (
          <table className="w-full border-collapse text-[0.92rem] tabular-nums [&_th]:whitespace-nowrap [&_th]:px-6 [&_th]:pb-3.5 [&_th]:pt-5 [&_th]:text-left [&_th]:text-eyebrow [&_th]:font-medium [&_th]:uppercase [&_th]:tracking-[0.14em] [&_th]:text-ink-3 [&_td]:border-t [&_td]:border-line [&_td]:px-6 [&_td]:py-[18px] [&_td]:align-top [&_a]:font-medium [&_a]:text-ink [&_a]:no-underline [&_a]:border-b [&_a]:border-line-strong [&_a]:transition-colors [&_a]:duration-300 hover:[&_a]:text-red">
            <thead>
              <tr>
                <th>Order</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Location</th>
                <th>Qty</th>
                <th>Total</th>
                <th>Source</th>
                <th>Payment</th>
                <th>Fulfilment</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => {
                const f = o.fulfilment?.status ?? 'new';
                const a = o.attribution;
                return (
                  <tr key={o.publicId}>
                    <td>
                      <Link href={`/admin/orders/${o.publicId}`}>{orderRef(o)}</Link>
                    </td>
                    <td className="text-caption text-ink-3">{when(o.paidAt ?? o.createdAt)}</td>
                    <td>
                      {o.customer.name}
                      <div className="text-caption text-ink-3">
                        {o.customer.phone}
                        {o.customer.email ? ` · ${o.customer.email}` : ''}
                      </div>
                    </td>
                    <td className="text-caption text-ink-3">
                      {o.customer.city}, {o.customer.state}
                    </td>
                    <td>{o.qty}</td>
                    <td>
                      {inr(o.pricing.total)}
                      {o.pricing.couponCode && <div className="text-caption text-ink-3">{o.pricing.couponCode}</div>}
                    </td>
                    <td>
                      {a?.creatorSlug && <div>{a.creatorSlug}</div>}
                      <div className="text-caption text-ink-3">{a?.utmSource ?? (a?.creatorSlug ? '' : 'direct')}</div>
                    </td>
                    <td>
                      <span className={`${BADGE} ${badgeTone(o.status)}`}>{o.status}</span>
                    </td>
                    <td>
                      <span className={`${BADGE} ${badgeTone(f)}`}>{f}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-6 flex items-center gap-3.5">
        {filters.page > 1 && (
          <Link
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-line-strong bg-transparent text-ink hover:border-ink hover:bg-white`}
            href={`/admin/orders${qs({ page: filters.page - 1 })}`}
          >
            ← Newer
          </Link>
        )}
        <span className="text-caption text-ink-3">
          Page {filters.page} of {pages}
        </span>
        {filters.page < pages && (
          <Link
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-line-strong bg-transparent text-ink hover:border-ink hover:bg-white`}
            href={`/admin/orders${qs({ page: filters.page + 1 })}`}
          >
            Older →
          </Link>
        )}
      </div>
    </main>
  );
}
