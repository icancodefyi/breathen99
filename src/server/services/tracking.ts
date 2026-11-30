import 'server-only';
import { randomInt } from 'node:crypto';
import { ordersCol, trackingLinksCol, trackingVisitsCol } from '@/server/models/collections';
import type { TrackingLinkDoc } from '@/server/models/types';
import { HttpError } from '@/lib/http';

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

function newSlug(): string {
  return Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
}

export interface TrackingLinkRow extends TrackingLinkDoc {
  clicks: number;
  orders: number;
  revenue: number;
}

export async function listTrackingLinks(): Promise<TrackingLinkRow[]> {
  const [links, clicks, sales] = await Promise.all([
    (await trackingLinksCol()).find({}).sort({ createdAt: -1 }).limit(500).toArray(),
    (await trackingVisitsCol())
      .aggregate<{ _id: string; n: number }>([{ $group: { _id: '$linkSlug', n: { $sum: 1 } } }])
      .toArray(),
    (await ordersCol())
      .aggregate<{ _id: string; orders: number; revenue: number }>([
        { $match: { status: 'paid', 'attribution.trackingSlug': { $nin: [null] } } },
        { $group: { _id: '$attribution.trackingSlug', orders: { $sum: 1 }, revenue: { $sum: '$pricing.total' } } },
      ])
      .toArray(),
  ]);
  const clickBy = new Map(clicks.map((c) => [c._id, c.n]));
  const saleBy = new Map(sales.map((s) => [s._id, s]));
  return links.map((l) => ({
    ...l,
    clicks: clickBy.get(l.slug) ?? 0,
    orders: saleBy.get(l.slug)?.orders ?? 0,
    revenue: saleBy.get(l.slug)?.revenue ?? 0,
  }));
}

export async function createTrackingLink(input: {
  name: string;
  platform: string;
  utmSource: string;
  utmMedium?: string;
  utmCampaign?: string;
  destination: 'home' | 'checkout';
}) {
  const col = await trackingLinksCol();
  const now = new Date();
  for (let attempt = 0; attempt < 3; attempt++) {
    const slug = newSlug();
    try {
      await col.insertOne({
        slug,
        name: input.name,
        platform: input.platform,
        utmSource: input.utmSource,
        utmMedium: input.utmMedium ?? null,
        utmCampaign: input.utmCampaign ?? null,
        destination: input.destination,
        active: true,
        createdAt: now,
        updatedAt: now,
      });
      return slug;
    } catch (err) {
      if ((err as { code?: number }).code !== 11000) throw err;
    }
  }
  throw new HttpError(500, 'Could not create the link. Please try again.');
}

export async function updateTrackingLink(slug: string, patch: { active?: boolean; name?: string }) {
  const res = await (await trackingLinksCol()).updateOne({ slug }, { $set: { ...patch, updatedAt: new Date() } });
  if (!res.matchedCount) throw new HttpError(404, 'Link not found.');
}

/** Deletes a tracking link. Its past visits and orders stay in the records. */
export async function deleteTrackingLink(slug: string) {
  const res = await (await trackingLinksCol()).deleteOne({ slug });
  if (!res.deletedCount) throw new HttpError(404, 'Link not found.');
}

export async function findActiveTrackingLink(slug: string): Promise<TrackingLinkDoc | null> {
  return (await trackingLinksCol()).findOne({ slug, active: true });
}

export async function recordTrackingVisit(slug: string) {
  await (await trackingVisitsCol()).insertOne({ linkSlug: slug, createdAt: new Date() });
}
