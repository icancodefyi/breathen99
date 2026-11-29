import 'server-only';
import { ordersCol, visitsCol } from '@/server/models/collections';
import { orderSources, orderStats } from './admin-orders';

export interface SourceRow {
  source: string | null;
  visits: number;
  orders: number;
  revenue: number;
}

const DAY = 24 * 60 * 60 * 1000;

/** Dashboard numbers: sales, the last week, link visits, and where paid orders came from. */
export async function overview() {
  const since = new Date(Date.now() - 7 * DAY);
  const [stats, last7, visitRows, sourceRows] = await Promise.all([
    orderStats(),
    (await ordersCol()).countDocuments({ status: 'paid', paidAt: { $gte: since } }),
    (await visitsCol())
      .aggregate<{ _id: string | null; n: number }>([{ $group: { _id: '$utmSource', n: { $sum: 1 } } }])
      .toArray(),
    orderSources(),
  ]);

  const bySource = new Map<string | null, SourceRow>();
  for (const v of visitRows) bySource.set(v._id, { source: v._id, visits: v.n, orders: 0, revenue: 0 });
  for (const s of sourceRows) {
    const row = bySource.get(s._id) ?? { source: s._id, visits: 0, orders: 0, revenue: 0 };
    bySource.set(s._id, { ...row, orders: s.orders, revenue: s.revenue });
  }
  const sources = [...bySource.values()].sort((a, b) => b.revenue - a.revenue || b.visits - a.visits);
  const visits = visitRows.reduce((sum, v) => sum + v.n, 0);

  return {
    ...stats,
    averageOrder: stats.paidOrders > 0 ? Math.round(stats.revenue / stats.paidOrders) : 0,
    last7Orders: last7,
    visits,
    sources,
  };
}
