import 'server-only';
import { couponsCol } from '@/server/models/collections';
import type { CouponDoc } from '@/server/models/types';
import { HttpError } from '@/lib/http';
import { type CouponPackQty } from '@/lib/coupon-pack';
import type { FixedPrice, PackOffer } from '@/lib/coupon-offer';

export interface ValidCoupon {
  code: string;
  discountType: 'percent' | 'flat' | 'fixed';
  discountPct: number;
  /** The flat rupee amount off (0 for a percentage coupon). */
  discountRupees: number;
  /** The set price of each pack for a fixed-price coupon (empty otherwise). */
  fixedPrices: FixedPrice[];
  /** The percentage off the MRP for each pack, for a per-can percentage coupon (empty otherwise). */
  packOffers: PackOffer[];
  creatorSlug: string | null;
  /** The pack the coupon is limited to, or null for every pack. */
  packQty: CouponPackQty;
}

/** Returns the coupon if it can be used right now, otherwise null. */
export async function findValidCoupon(code: string): Promise<ValidCoupon | null> {
  const col = await couponsCol();
  const c = await col.findOne({ code });
  if (!c || !c.active) return null;
  if (c.expiresAt && c.expiresAt.getTime() < Date.now()) return null;
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) return null;
  return {
    code: c.code,
    discountType: c.discountType ?? 'percent',
    discountPct: c.discountPct,
    discountRupees: c.discountRupees ?? 0,
    fixedPrices: c.fixedPrices ?? [],
    packOffers: c.packOffers ?? [],
    creatorSlug: c.creatorSlug ?? null,
    packQty: c.discountType === 'fixed' || c.packOffers?.length ? null : (c.packQty ?? null),
  };
}

/** Counted once per paid order (see markOrderPaid). */
export async function recordCouponUse(code: string) {
  const col = await couponsCol();
  await col.updateOne({ code }, { $inc: { usedCount: 1 } });
}

export async function getCoupon(code: string): Promise<CouponDoc | null> {
  return (await couponsCol()).findOne({ code });
}

/** Expiry is the end of the chosen day in India (IST, UTC+5:30). */
export function expiryFromDate(yyyyMmDd: string | null): Date | null {
  return yyyyMmDd ? new Date(`${yyyyMmDd}T23:59:59+05:30`) : null;
}

export interface CouponInput {
  code: string;
  name?: string | null;
  discountType?: 'percent' | 'flat' | 'fixed';
  /** Used for a percentage coupon. */
  discountPct: number;
  /** Used for a flat coupon: the rupee amount off. */
  discountRupees?: number | null;
  /** Used for a fixed-price coupon: the price of each pack. */
  fixedPrices?: FixedPrice[] | null;
  /** Used for a per-can percentage coupon: the percentage off the MRP for each pack. */
  packOffers?: PackOffer[] | null;
  usageLimit: number | null;
  expiresOn: string | null;
  creatorSlug?: string | null;
  /** Pack size the coupon is limited to, or null for every pack. */
  packQty?: CouponPackQty;
}

export async function createCoupon(input: CouponInput) {
  const col = await couponsCol();
  const expiresAt = expiryFromDate(input.expiresOn);
  if (expiresAt && Number.isNaN(expiresAt.getTime())) throw new HttpError(400, 'Pick a valid date.');
  const now = new Date();
  try {
    await col.insertOne({
      code: input.code,
      name: input.name?.trim() || input.code,
      discountType: input.discountType ?? 'percent',
      discountPct: input.discountType === 'flat' ? 0 : input.discountPct,
      discountRupees: input.discountType === 'flat' ? (input.discountRupees ?? null) : null,
      fixedPrices: input.discountType === 'fixed' ? (input.fixedPrices ?? null) : null,
      packOffers: input.packOffers?.length ? input.packOffers : null,
      // Fixed-price and per-can coupons carry their own value for every pack, so they are not limited to one pack.
      packQty: input.discountType === 'fixed' || input.packOffers?.length ? null : (input.packQty ?? null),
      active: true,
      usageLimit: input.usageLimit,
      expiresAt,
      usedCount: 0,
      creatorSlug: input.creatorSlug ?? null,
      createdAt: now,
      updatedAt: now,
    });
  } catch (err) {
    if ((err as { code?: number }).code === 11000) throw new HttpError(409, 'A coupon with this code already exists.');
    throw err;
  }
}

export interface CouponPatch {
  active?: boolean;
  name?: string;
  discountPct?: number;
  discountRupees?: number;
  fixedPrices?: FixedPrice[];
  packOffers?: PackOffer[];
  packQty?: CouponPackQty;
  usageLimit?: number | null;
  /** null = never expires. Leave undefined to keep the current expiry. */
  expiresOn?: string | null;
}

/** Edits a coupon. The code itself never changes, because orders keep a record of it. */
export async function updateCoupon(code: string, patch: CouponPatch) {
  const col = await couponsCol();
  const set: Partial<CouponDoc> = { updatedAt: new Date() };
  if (patch.active !== undefined) set.active = patch.active;
  if (patch.name !== undefined) set.name = patch.name;
  if (patch.discountPct !== undefined) set.discountPct = patch.discountPct;
  if (patch.discountRupees !== undefined) set.discountRupees = patch.discountRupees;
  if (patch.fixedPrices !== undefined) set.fixedPrices = patch.fixedPrices;
  if (patch.packOffers !== undefined) set.packOffers = patch.packOffers;
  if (patch.packQty !== undefined) set.packQty = patch.packQty;
  if (patch.usageLimit !== undefined) set.usageLimit = patch.usageLimit;
  if (patch.expiresOn !== undefined) {
    const expiresAt = expiryFromDate(patch.expiresOn);
    if (expiresAt && Number.isNaN(expiresAt.getTime())) throw new HttpError(400, 'Pick a valid date.');
    set.expiresAt = expiresAt;
  }
  const res = await col.updateOne({ code }, { $set: set });
  if (!res.matchedCount) throw new HttpError(404, 'Coupon not found.');
}

/** Deletes a coupon. Past orders keep the code they used, so their records stay complete. */
export async function deleteCoupon(code: string) {
  const res = await (await couponsCol()).deleteOne({ code });
  if (!res.deletedCount) throw new HttpError(404, 'Coupon not found.');
}

export type CouponStatus = 'Off' | 'Expired' | 'Used up' | 'Active';

export function couponStatus(c: Pick<CouponDoc, 'active' | 'expiresAt' | 'usageLimit' | 'usedCount'>, now: number) {
  const expired = Boolean(c.expiresAt && c.expiresAt.getTime() < now);
  const used = c.usageLimit != null && c.usedCount >= c.usageLimit;
  const status: CouponStatus = !c.active ? 'Off' : expired ? 'Expired' : used ? 'Used up' : 'Active';
  return status;
}

/** The admin list, with each coupon's status worked out once here (the clock is read outside the page render). */
export async function listCouponsWithStatus() {
  const now = Date.now();
  const rows = await (await couponsCol()).find({}).sort({ createdAt: -1 }).limit(500).toArray();
  return rows.map((c) => ({ ...c, status: couponStatus(c, now) }));
}

/** One coupon with its status, for the admin detail page. */
export async function getCouponWithStatus(code: string) {
  const c = await getCoupon(code);
  return c ? { ...c, status: couponStatus(c, Date.now()) } : null;
}
