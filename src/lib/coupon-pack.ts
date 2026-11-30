import { PACK_QTYS, packDisplay } from '@/config/pricing';

/**
 * Which pack a coupon works on. `null` (or missing, for older coupons) means every pack.
 * A number means only the pack with that many cans.
 */
export type CouponPackQty = number | null;

/** True when a coupon with this pack setting can be used on an order of `qty` cans. */
export function couponAppliesToPack(couponPackQty: CouponPackQty | undefined, qty: number): boolean {
  return couponPackQty == null || couponPackQty === qty;
}

/** Short name for a coupon's pack, e.g. "All packs" or "Pack of 2". */
export function couponPackLabel(couponPackQty: CouponPackQty | undefined): string {
  if (couponPackQty == null) return 'All packs';
  return packDisplay[couponPackQty]?.label ?? `${couponPackQty} cans`;
}

/** The pack sizes a coupon can be limited to. */
export const COUPON_PACK_CHOICES = PACK_QTYS;
