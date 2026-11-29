import Link from 'next/link';
import styles from '@/components/admin/admin.module.css';
import PageHead from '@/components/admin/PageHead';
import { inr, when } from '@/components/admin/format';
import { orderFiltersSchema } from '@/lib/validation/admin';
import { requireAdminPage } from '@/server/services/admin-auth';
import { listOrders } from '@/server/services/admin-orders';
import { orderRef } from '@/server/emails/templates';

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
    <main className={styles.main}>
      <PageHead eyebrow="Sales" title="Orders" lede={`${total} order${total === 1 ? '' : 's'} match these filters.`}>
        <a className={styles.btnGhost} href={`/api/admin/orders/export${exportQs}`}>
          Export CSV
        </a>
      </PageHead>

      <form method="get" action="/admin/orders" className={styles.filters}>
        <label className={styles.field}>
          Search
          <input
            className={styles.input}
            name="q"
            defaultValue={filters.q ?? ''}
            placeholder="Name, phone, email, order ID"
          />
        </label>
        <label className={styles.field}>
          Source
          <input
            className={styles.input}
            name="source"
            defaultValue={filters.source ?? ''}
            placeholder="creator or utm source"
          />
        </label>
        <label className={styles.field}>
          Payment
          <select className={styles.select} name="status" defaultValue={filters.status}>
            <option value="paid">Paid</option>
            <option value="created">Awaiting payment</option>
            <option value="failed">Failed</option>
            <option value="all">All</option>
          </select>
        </label>
        <label className={styles.field}>
          Fulfilment
          <select className={styles.select} name="fulfilment" defaultValue={filters.fulfilment}>
            <option value="all">All</option>
            <option value="new">New (to ship)</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </label>
        <button type="submit" className={styles.btn}>
          Filter
        </button>
      </form>

      <div className={styles.tableWrap}>
        {orders.length === 0 ? (
          <div className={styles.empty}>No orders match these filters.</div>
        ) : (
          <table className={styles.table}>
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
                    <td className={styles.muted}>{when(o.paidAt ?? o.createdAt)}</td>
                    <td>
                      {o.customer.name}
                      <div className={styles.muted}>
                        {o.customer.phone}
                        {o.customer.email ? ` · ${o.customer.email}` : ''}
                      </div>
                    </td>
                    <td className={styles.muted}>
                      {o.customer.city}, {o.customer.state}
                    </td>
                    <td>{o.qty}</td>
                    <td>
                      {inr(o.pricing.total)}
                      {o.pricing.couponCode && <div className={styles.muted}>{o.pricing.couponCode}</div>}
                    </td>
                    <td>
                      {a?.creatorSlug && <div>{a.creatorSlug}</div>}
                      <div className={styles.muted}>{a?.utmSource ?? (a?.creatorSlug ? '' : 'direct')}</div>
                    </td>
                    <td>
                      <span className={`${styles.badge} ${styles[o.status]}`}>{o.status}</span>
                    </td>
                    <td>
                      <span className={`${styles.badge} ${styles[f]}`}>{f}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className={styles.pager}>
        {filters.page > 1 && (
          <Link className={`${styles.btn} ${styles.btnGhost}`} href={`/admin/orders${qs({ page: filters.page - 1 })}`}>
            ← Newer
          </Link>
        )}
        <span className={styles.muted}>
          Page {filters.page} of {pages}
        </span>
        {filters.page < pages && (
          <Link className={`${styles.btn} ${styles.btnGhost}`} href={`/admin/orders${qs({ page: filters.page + 1 })}`}>
            Older →
          </Link>
        )}
      </div>
    </main>
  );
}
