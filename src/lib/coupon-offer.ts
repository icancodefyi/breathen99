import type { CouponPackQty } from '@/lib/coupon-pack';

/** A coupon's fixed rupee price for each pack, e.g. [{ qty: 1, price: 625 }, ...]. */
export interface FixedPrice {
  qty: number;
  price: number;
}

/** The price a fixed-price coupon sets for one pack, or null when it has no price for that pack. */
export function fixedPriceFor(fixedPrices: FixedPrice[] | null | undefined, qty: number): number | null {
  return fixedPrices?.find((f) => f.qty === qty)?.price ?? null;
}

/** What one can size gets from a per-can coupon: a percentage off the MRP, or a rupee amount off it. */
export interface PackOffer {
  qty: number;
  type: 'percent' | 'flat';
  value: number;
}

/** The offer a per-can coupon gives one pack, or null when it has none for that pack. */
export function offerFor(packOffers: PackOffer[] | null | undefined, qty: number): PackOffer | null {
  return packOffers?.find((p) => p.qty === qty) ?? null;
}

/** Whether a coupon can be used on this pack: a fixed-price coupon needs a price for it, others may be pack-limited. */
export function couponUsableOn(
  coupon: {
    discountType: 'percent' | 'flat' | 'fixed';
    fixedPrices?: FixedPrice[];
    packOffers?: PackOffer[] | null;
    packQty?: CouponPackQty;
  },
  qty: number,
): boolean {
  if (coupon.discountType === 'fixed') return fixedPriceFor(coupon.fixedPrices, qty) != null;
  if (coupon.packOffers?.length) return offerFor(coupon.packOffers, qty) != null;
  return coupon.packQty == null || coupon.packQty === qty;
}
