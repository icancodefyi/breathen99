import 'server-only';
import { creatorsCol, couponsCol, ordersCol, visitsCol } from '@/server/models/collections';
import type { CreatorDoc } from '@/server/models/types';
import { HttpError } from '@/lib/http';
import type { Attribution } from '@/lib/attribution';
import { createCoupon, couponStatus, getCoupon, type CouponStatus } from './coupons';
import { couponDiscountLabel, fixedPricesLabel, packOffersLabel } from '@/lib/pricing';
import { creatorPasswordFor, passwordFields } from '@/lib/creator-password';
import { getServerEnv } from '@/lib/env';
import type { FixedPrice, PackOffer } from '@/lib/coupon-offer';

export interface CreatorStats {
  visits: number;
  orders: number;
  revenue: number;
  cans: number;
}

export interface CreatorRow extends CreatorDoc, CreatorStats {
  couponStatus: CouponStatus;
  /** How the creator's discount reads, e.g. "10% off" or "₹100 off". */
  discountLabel: string;
  usedCount: number;
}

const emptyStats = (): CreatorStats => ({ visits: 0, orders: 0, revenue: 0, cans: 0 });

/** Visits and paid orders per creator, in two queries (not one per creator). */
async function statsBySlug(): Promise<Map<string, CreatorStats>> {
  const [visitRows, orderRows] = await Promise.all([
    (await visitsCol())
      .aggregate<{ _id: string; n: number }>([{ $group: { _id: '$creatorSlug', n: { $sum: 1 } } }])
      .toArray(),
    (await ordersCol())
      .aggregate<{ _id: string; orders: number; revenue: number; cans: number }>([
        { $match: { status: 'paid', 'attribution.creatorSlug': { $nin: [null] } } },
        {
          $group: {
            _id: '$attribution.creatorSlug',
            orders: { $sum: 1 },
            revenue: { $sum: '$pricing.total' },
            cans: { $sum: '$qty' },
          },
        },
      ])
      .toArray(),
  ]);
  const map = new Map<string, CreatorStats>();
  for (const v of visitRows) map.set(v._id, { ...emptyStats(), visits: v.n });
  for (const o of orderRows) {
    const s = map.get(o._id) ?? emptyStats();
    map.set(o._id, { ...s, orders: o.orders, revenue: o.revenue, cans: o.cans });
  }
  return map;
}

export async function listCreators(): Promise<CreatorRow[]> {
  const [creators, stats, coupons] = await Promise.all([
    (await creatorsCol()).find({}).sort({ createdAt: -1 }).limit(500).toArray(),
    statsBySlug(),
    (await couponsCol()).find({ creatorSlug: { $ne: null } }).toArray(),
  ]);
  const now = Date.now();
  const couponByCode = new Map(coupons.map((c) => [c.code, c]));
  return creators.map((c) => {
    const coupon = couponByCode.get(c.couponCode);
    return {
      ...c,
      ...(stats.get(c.slug) ?? emptyStats()),
      couponStatus: coupon ? couponStatus(coupon, now) : 'Off',
      discountLabel: coupon
        ? couponDiscountLabel(coupon.discountPct, coupon.discountType === 'flat' ? (coupon.discountRupees ?? 0) : 0)
        : '—',
      usedCount: coupon?.usedCount ?? 0,
    };
  });
}

/** Deletes a creator and their coupon. Past visits and orders stay in the records, under the creator's link name. */
export async function deleteCreator(slug: string) {
  const creator = await getCreator(slug);
  if (!creator) throw new HttpError(404, 'Creator not found.');
  await (await couponsCol()).deleteOne({ code: creator.couponCode, creatorSlug: slug });
  await (await creatorsCol()).deleteOne({ slug });
}

export async function getCreator(slug: string): Promise<CreatorDoc | null> {
  return (await creatorsCol()).findOne({ slug });
}

export async function createCreator(input: {
  slug: string;
  name: string;
  handle: string | null;
  couponCode: string;
  discountType?: 'percent' | 'flat' | 'fixed';
  discountPct?: number;
  discountRupees?: number | null;
  packOffers?: PackOffer[] | null;
  fixedPrices?: FixedPrice[] | null;
  destination?: 'home' | 'checkout';
  usageLimit: number | null;
  expiresOn: string | null;
}) {
  if (await getCreator(input.slug)) throw new HttpError(409, 'A creator with this link name already exists.');

  // The creator's coupon is created first so the creator never exists without one.
  await createCoupon({
    code: input.couponCode,
    name: `${input.name} (creator)`,
    discountType: input.discountType ?? 'percent',
    discountPct: input.discountPct ?? 0,
    discountRupees: input.discountRupees ?? null,
    packOffers: input.packOffers ?? null,
    fixedPrices: input.fixedPrices ?? null,
    usageLimit: input.usageLimit,
    expiresOn: input.expiresOn,
    creatorSlug: input.slug,
  });

  const now = new Date();
  try {
    await (
      await creatorsCol()
    ).insertOne({
      slug: input.slug,
      name: input.name,
      handle: input.handle,
      couponCode: input.couponCode,
      destination: input.destination ?? 'checkout',
      ...passwordFields(creatorPasswordFor(input.name), getServerEnv().ADMIN_SESSION_SECRET),
      active: true,
      createdAt: now,
      updatedAt: now,
    });
  } catch (err) {
    await (await couponsCol()).deleteOne({ code: input.couponCode, creatorSlug: input.slug });
    if ((err as { code?: number }).code === 11000)
      throw new HttpError(409, 'A creator with this link name already exists.');
    throw err;
  }
}

export async function updateCreator(slug: string, patch: { name?: string; handle?: string | null; active?: boolean }) {
  const res = await (await creatorsCol()).updateOne({ slug }, { $set: { ...patch, updatedAt: new Date() } });
  if (!res.matchedCount) throw new HttpError(404, 'Creator not found.');
}

/** The creator behind a live link, or null when the link is unknown or switched off. */
export async function findActiveCreator(slug: string): Promise<CreatorDoc | null> {
  return (await creatorsCol()).findOne({ slug, active: true });
}

export async function recordVisit(slug: string, attr: Pick<Attribution, 'utmSource' | 'utmMedium' | 'utmCampaign'>) {
  await (
    await visitsCol()
  ).insertOne({
    creatorSlug: slug,
    utmSource: attr.utmSource,
    utmMedium: attr.utmMedium,
    utmCampaign: attr.utmCampaign,
    createdAt: new Date(),
  });
}

export interface CreatorDetail {
  creator: CreatorDoc;
  coupon: Awaited<ReturnType<typeof getCoupon>>;
  couponStatus: CouponStatus | 'Missing';
  stats: CreatorStats;
  conversion: number;
  bySource: { source: string | null; visits: number; orders: number; revenue: number }[];
  byCampaign: { campaign: string | null; visits: number }[];
  recentOrders: {
    publicId: string;
    createdAt: Date;
    customerName: string;
    qty: number;
    total: number;
    status: string;
    utmSource: string | null;
  }[];
}

export async function getCreatorDetail(slug: string): Promise<CreatorDetail | null> {
  const creator = await getCreator(slug);
  if (!creator) return null;
  const coupon = await getCoupon(creator.couponCode);

  const [visitsBy, campaignRows, orderRows, recent] = await Promise.all([
    (await visitsCol())
      .aggregate<{ _id: string | null; n: number }>([
        { $match: { creatorSlug: slug } },
        { $group: { _id: '$utmSource', n: { $sum: 1 } } },
      ])
      .toArray(),
    (await visitsCol())
      .aggregate<{ _id: string | null; n: number }>([
        { $match: { creatorSlug: slug } },
        { $group: { _id: '$utmCampaign', n: { $sum: 1 } } },
      ])
      .toArray(),
    (await ordersCol())
      .aggregate<{ _id: string | null; orders: number; revenue: number; cans: number }>([
        { $match: { status: 'paid', 'attribution.creatorSlug': slug } },
        {
          $group: {
            _id: '$attribution.utmSource',
            orders: { $sum: 1 },
            revenue: { $sum: '$pricing.total' },
            cans: { $sum: '$qty' },
          },
        },
      ])
      .toArray(),
    (await ordersCol()).find({ 'attribution.creatorSlug': slug }).sort({ createdAt: -1 }).limit(50).toArray(),
  ]);

  const stats = emptyStats();
  const sources = new Map<string | null, { source: string | null; visits: number; orders: number; revenue: number }>();
  for (const v of visitsBy) {
    stats.visits += v.n;
    sources.set(v._id, { source: v._id, visits: v.n, orders: 0, revenue: 0 });
  }
  for (const o of orderRows) {
    stats.orders += o.orders;
    stats.revenue += o.revenue;
    stats.cans += o.cans;
    const s = sources.get(o._id) ?? { source: o._id, visits: 0, orders: 0, revenue: 0 };
    sources.set(o._id, { ...s, orders: o.orders, revenue: o.revenue });
  }

  return {
    creator,
    coupon,
    couponStatus: coupon ? couponStatus(coupon, Date.now()) : 'Missing',
    stats,
    conversion: stats.visits > 0 ? stats.orders / stats.visits : 0,
    bySource: [...sources.values()].sort((a, b) => b.visits - a.visits),
    byCampaign: campaignRows.map((c) => ({ campaign: c._id, visits: c.n })).sort((a, b) => b.visits - a.visits),
    recentOrders: recent.map((o) => ({
      publicId: o.publicId,
      createdAt: o.createdAt,
      customerName: o.customer.name,
      qty: o.qty,
      total: o.pricing.total,
      status: o.status,
      utmSource: o.attribution?.utmSource ?? null,
    })),
  };
}

/**
 * What a creator sees about their own link and coupon. Totals only: no customer details, and no order IDs
 * (an order ID opens that customer's order and invoice pages).
 */
export async function getCreatorDashboard(slug: string) {
  const detail = await getCreatorDetail(slug);
  if (!detail) return null;
  const { creator, coupon, stats, conversion, bySource } = detail;
  const recent = await (await ordersCol())
    .find({ status: 'paid', 'attribution.creatorSlug': slug })
    .sort({ createdAt: -1 })
    .limit(50)
    .toArray();

  return {
    name: creator.name,
    slug: creator.slug,
    coupon: coupon && {
      code: coupon.code,
      discount: coupon.fixedPrices?.length
        ? fixedPricesLabel(coupon.fixedPrices)
        : coupon.packOffers?.length
          ? packOffersLabel(coupon.packOffers)
          : couponDiscountLabel(coupon.discountPct, coupon.discountType === 'flat' ? (coupon.discountRupees ?? 0) : 0),
      status: detail.couponStatus,
      uses: coupon.usedCount,
      limit: coupon.usageLimit ?? null,
      expiresAt: coupon.expiresAt ?? null,
    },
    stats,
    conversion,
    bySource,
    sales: recent.map((o) => ({ date: o.paidAt ?? o.createdAt, cans: o.qty, total: o.pricing.total })),
  };
}

export type CreatorDashboard = NonNullable<Awaited<ReturnType<typeof getCreatorDashboard>>>;
