import 'server-only';
import { couponsCol } from '@/server/models/collections';
import type { CouponDoc } from '@/server/models/types';
import { HttpError } from '@/lib/http';

export interface ValidCoupon {
  code: string;
  discountPct: number;
}

/** Returns the coupon if it can be used right now, otherwise null. */
export async function findValidCoupon(code: string): Promise<ValidCoupon | null> {
  const col = await couponsCol();
  const c = await col.findOne({ code });
  if (!c || !c.active) return null;
  if (c.expiresAt && c.expiresAt.getTime() < Date.now()) return null;
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) return null;
  return { code: c.code, discountPct: c.discountPct };
}

/** Counted once per paid order (see markOrderPaid). */
export async function recordCouponUse(code: string) {
  const col = await couponsCol();
  await col.updateOne({ code }, { $inc: { usedCount: 1 } });
}

export async function listCoupons(): Promise<CouponDoc[]> {
  const col = await couponsCol();
  return col.find({}).sort({ createdAt: -1 }).limit(500).toArray();
}

/** Expiry is the end of the chosen day in India (IST, UTC+5:30). */
export function expiryFromDate(yyyyMmDd: string | null): Date | null {
  return yyyyMmDd ? new Date(`${yyyyMmDd}T23:59:59+05:30`) : null;
}

export async function createCoupon(input: {
  code: string;
  discountPct: number;
  usageLimit: number | null;
  expiresOn: string | null;
}) {
  const col = await couponsCol();
  const expiresAt = expiryFromDate(input.expiresOn);
  if (expiresAt && Number.isNaN(expiresAt.getTime())) throw new HttpError(400, 'Pick a valid date.');
  try {
    await col.insertOne({
      code: input.code,
      discountPct: input.discountPct,
      active: true,
      usageLimit: input.usageLimit,
      expiresAt,
      usedCount: 0,
      createdAt: new Date(),
    });
  } catch (err) {
    if ((err as { code?: number }).code === 11000) throw new HttpError(409, 'A coupon with this code already exists.');
    throw err;
  }
}

export async function setCouponActive(code: string, active: boolean) {
  const col = await couponsCol();
  const res = await col.updateOne({ code }, { $set: { active } });
  if (!res.matchedCount) throw new HttpError(404, 'Coupon not found.');
}

export type CouponStatus = 'Off' | 'Expired' | 'Used up' | 'Active';

/** The admin list, with each coupon's status worked out once here (the clock is read outside the page render). */
export async function listCouponsWithStatus() {
  const now = Date.now();
  return (await listCoupons()).map((c) => {
    const expired = Boolean(c.expiresAt && c.expiresAt.getTime() < now);
    const used = c.usageLimit != null && c.usedCount >= c.usageLimit;
    const status: CouponStatus = !c.active ? 'Off' : expired ? 'Expired' : used ? 'Used up' : 'Active';
    return { ...c, status };
  });
}
