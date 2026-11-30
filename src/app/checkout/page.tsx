import CheckoutClient from '@/components/checkout/CheckoutClient';
import { findValidCoupon } from '@/server/services/coupons';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Creator links land here as /checkout?coupon=CODE. The coupon is checked on the server, then applied. */
export default async function CheckoutPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = (await searchParams).coupon;
  const code = typeof raw === 'string' ? raw.trim().toUpperCase().slice(0, 30) : '';
  const valid = /^[A-Z0-9_-]{2,30}$/.test(code) ? await findValidCoupon(code) : null;
  return (
    <CheckoutClient
      initialCoupon={
        valid
          ? {
              code: valid.code,
              kind: valid.discountType,
              pct: valid.discountType === 'percent' ? valid.discountPct : 0,
              flat: valid.discountType === 'flat' ? valid.discountRupees : 0,
              fixed: valid.fixedPrices,
              packOffers: valid.packOffers,
              packQty: valid.packQty,
            }
          : null
      }
      initialCouponInput={code}
    />
  );
}
