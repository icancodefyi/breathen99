import 'server-only';
import type { Filter } from 'mongodb';
import { ordersCol } from '@/server/models/collections';
import type { FulfilmentStatus, OrderDoc } from '@/server/models/types';
import type { OrderFilters } from '@/lib/validation/admin';

export const PAGE_SIZE = 25;
export const EXPORT_LIMIT = 5000;

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

type ListFilters = Pick<OrderFilters, 'q' | 'status' | 'fulfilment' | 'source'>;

function buildFilter(f: ListFilters): Filter<OrderDoc> {
  const filter: Filter<OrderDoc> = {};
  const and: Filter<OrderDoc>[] = [];
  if (f.status !== 'all') filter.status = f.status as OrderDoc['status'];
  if (f.fulfilment !== 'all') {
    // Orders created before fulfilment tracking count as "new".
    and.push(
      f.fulfilment === 'new'
        ? { $or: [{ 'fulfilment.status': 'new' }, { fulfilment: { $exists: false } }] }
        : { 'fulfilment.status': f.fulfilment },
    );
  }
  if (f.source) {
    // A source is either a creator's link name or a UTM source (e.g. "instagram").
    and.push({
      $or: [
        { 'attribution.creatorSlug': f.source },
        { 'attribution.trackingSlug': f.source },
        { 'attribution.utmSource': f.source },
      ],
    });
  }
  if (and.length) filter.$and = and;
  if (f.q) {
    const rx = new RegExp(escapeRegex(f.q), 'i');
    filter.$or = [
      { 'customer.name': rx },
      { 'customer.email': rx },
      { 'customer.phone': rx },
      { 'customer.city': rx },
      { publicId: new RegExp('^' + escapeRegex(f.q.toLowerCase())) },
      { 'razorpay.paymentId': rx },
    ];
  }
  return filter;
}

export async function listOrders(f: OrderFilters) {
  const col = await ordersCol();
  const filter = buildFilter(f);
  const [orders, total] = await Promise.all([
    col
      .find(filter)
      .sort({ createdAt: -1 })
      .skip((f.page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .toArray(),
    col.countDocuments(filter),
  ]);
  return { orders, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function orderStats() {
  const col = await ordersCol();
  const [row] = await col
    .aggregate<{ count: number; revenue: number; cans: number }>([
      { $match: { status: 'paid' } },
      { $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: '$pricing.total' }, cans: { $sum: '$qty' } } },
    ])
    .toArray();
  const toShip = await col.countDocuments({
    status: 'paid',
    $or: [{ 'fulfilment.status': 'new' }, { fulfilment: { $exists: false } }],
  });
  return { paidOrders: row?.count ?? 0, revenue: row?.revenue ?? 0, cans: row?.cans ?? 0, toShip };
}

export async function exportOrders(f: ListFilters) {
  const col = await ordersCol();
  return col.find(buildFilter(f)).sort({ createdAt: -1 }).limit(EXPORT_LIMIT).toArray();
}

export async function getAdminOrder(publicId: string) {
  return (await ordersCol()).findOne({ publicId });
}

export async function updateFulfilment(publicId: string, status: FulfilmentStatus, note?: string) {
  const col = await ordersCol();
  return col.findOneAndUpdate(
    { publicId },
    { $set: { fulfilment: { status, ...(note ? { note } : {}), updatedAt: new Date() }, updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
}

/** Paid orders grouped by where they came from (creator link name or UTM source). */
export async function orderSources() {
  const col = await ordersCol();
  return col
    .aggregate<{ _id: string | null; orders: number; revenue: number }>([
      { $match: { status: 'paid' } },
      { $group: { _id: '$attribution.utmSource', orders: { $sum: 1 }, revenue: { $sum: '$pricing.total' } } },
    ])
    .toArray();
}
