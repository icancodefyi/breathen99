import 'server-only';
import type { Collection } from 'mongodb';
import { getDb } from '@/lib/db/mongo';
import type {
  CounterDoc,
  CouponDoc,
  CreatorDoc,
  OrderDoc,
  PricingDoc,
  RateLimitDoc,
  TrackingLinkDoc,
  TrackingVisitDoc,
  VisitDoc,
} from './types';

let indexesReady: Promise<void> | null = null;

async function ensureIndexes() {
  const db = await getDb();
  await Promise.all([
    db
      .collection('orders')
      .createIndexes([
        { key: { publicId: 1 }, unique: true },
        { key: { 'razorpay.orderId': 1 }, unique: true },
        { key: { createdAt: -1 } },
        { key: { status: 1, createdAt: -1 } },
        { key: { 'attribution.creatorSlug': 1 } },
        { key: { 'attribution.trackingSlug': 1 } },
      ]),
    db.collection('coupons').createIndexes([{ key: { code: 1 }, unique: true }, { key: { creatorSlug: 1 } }]),
    db.collection('creators').createIndexes([
      { key: { slug: 1 }, unique: true },
      { key: { couponCode: 1 }, unique: true },
    ]),
    db.collection('visits').createIndexes([{ key: { creatorSlug: 1, createdAt: -1 } }, { key: { createdAt: -1 } }]),
    db.collection('tracking_links').createIndexes([{ key: { slug: 1 }, unique: true }]),
    db.collection('tracking_visits').createIndexes([{ key: { linkSlug: 1, createdAt: -1 } }]),
    db.collection('rate_limits').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);
}

function ready() {
  indexesReady ??= ensureIndexes().catch((e) => {
    indexesReady = null;
    throw e;
  });
  return indexesReady;
}

export async function ordersCol(): Promise<Collection<OrderDoc>> {
  await ready();
  return (await getDb()).collection<OrderDoc>('orders');
}

export async function couponsCol(): Promise<Collection<CouponDoc>> {
  await ready();
  return (await getDb()).collection<CouponDoc>('coupons');
}

export async function creatorsCol(): Promise<Collection<CreatorDoc>> {
  await ready();
  return (await getDb()).collection<CreatorDoc>('creators');
}

export async function visitsCol(): Promise<Collection<VisitDoc>> {
  await ready();
  return (await getDb()).collection<VisitDoc>('visits');
}

export async function trackingLinksCol(): Promise<Collection<TrackingLinkDoc>> {
  await ready();
  return (await getDb()).collection<TrackingLinkDoc>('tracking_links');
}

export async function trackingVisitsCol(): Promise<Collection<TrackingVisitDoc>> {
  await ready();
  return (await getDb()).collection<TrackingVisitDoc>('tracking_visits');
}

export async function settingsCol(): Promise<Collection<PricingDoc>> {
  await ready();
  return (await getDb()).collection<PricingDoc>('settings');
}

export async function countersCol(): Promise<Collection<CounterDoc>> {
  await ready();
  return (await getDb()).collection<CounterDoc>('counters');
}

export async function rateLimitsCol(): Promise<Collection<RateLimitDoc>> {
  await ready();
  return (await getDb()).collection<RateLimitDoc>('rate_limits');
}
