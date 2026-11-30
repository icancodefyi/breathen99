import 'server-only';
import { randomBytes } from 'node:crypto';
import { ordersCol } from '@/server/models/collections';
import type { OrderDoc } from '@/server/models/types';
import { calcPrices, getPack } from '@/lib/pricing';
import { getPriceTable } from './pricing';
import { HttpError } from '@/lib/http';
import type { CreateOrderInput } from '@/lib/validation/order';
import type { Attribution } from '@/lib/attribution';
import { findValidCoupon, recordCouponUse } from './coupons';
import { couponPackLabel } from '@/lib/coupon-pack';
import { couponUsableOn, fixedPriceFor, offerFor } from '@/lib/coupon-offer';
import { ensureInvoice } from './invoices';
import { createRazorpayOrder, getRazorpayConfig } from './razorpay';

/**
 * `source` is the creator link / UTM cookie the buyer came in with. A creator's own coupon also
 * counts as that creator, even when the cookie is missing.
 */
export async function createOrder(input: CreateOrderInput, source: Attribution | null = null) {
  let couponCode: string | null = null;
  let couponPct = 0;
  let couponFlat = 0;
  let couponFixed: number | null = null;
  let couponCreator: string | null = null;
  if (input.couponCode) {
    const coupon = await findValidCoupon(input.couponCode);
    if (!coupon) throw new HttpError(400, 'This coupon is invalid or expired.', 'invalid_coupon');
    if (!couponUsableOn(coupon, input.qty)) {
      if (coupon.discountType === 'fixed')
        throw new HttpError(400, 'This code does not apply to that pack.', 'coupon_wrong_pack');
      throw new HttpError(
        400,
        `This code works only on the ${couponPackLabel(coupon.packQty)}. Choose that pack to use it.`,
        'coupon_wrong_pack',
      );
    }
    couponCode = coupon.code;
    if (coupon.discountType === 'fixed') couponFixed = fixedPriceFor(coupon.fixedPrices, input.qty);
    else if (coupon.discountType === 'flat') couponFlat = coupon.discountRupees;
    else {
      // A per-can coupon gives each pack its own offer: a percentage, or a rupee amount off the MRP.
      const offer = offerFor(coupon.packOffers, input.qty);
      if (offer?.type === 'flat') couponFlat = offer.value;
      else if (offer) couponPct = offer.value;
      else couponPct = coupon.discountPct;
    }
    couponCreator = coupon.creatorSlug;
  }
  const attribution: Attribution = {
    creatorSlug: couponCreator ?? source?.creatorSlug ?? null,
    trackingSlug: source?.trackingSlug ?? null,
    utmSource: source?.utmSource ?? null,
    utmMedium: source?.utmMedium ?? null,
    utmCampaign: source?.utmCampaign ?? null,
  };

  // Prices come from the database (set in the admin panel), never from the browser.
  const table = await getPriceTable();
  if (getPack(table, input.qty)?.inStock === false) {
    throw new HttpError(400, 'This pack is out of stock right now. Please choose another pack.', 'out_of_stock');
  }
  const price = calcPrices(table, input.qty, couponPct, couponFlat, couponFixed);
  if (price.total < 1) throw new HttpError(400, 'Invalid order total.');

  const publicId = randomBytes(16).toString('hex');
  const rzpOrder = await createRazorpayOrder({
    amountPaise: price.total * 100,
    receipt: publicId.slice(0, 40),
    notes: { publicId, qty: String(input.qty), coupon: couponCode ?? 'none' },
  });

  const now = new Date();
  const doc: OrderDoc = {
    publicId,
    status: 'created',
    customer: input.customer,
    ...(input.business
      ? {
          business: {
            companyName: input.business.companyName,
            gstin: input.business.gstin,
            billing: input.business.billing,
          },
        }
      : {}),
    qty: input.qty,
    pricing: {
      mrpTotal: price.mrpTotal,
      packPrice: price.packPrice,
      couponCode,
      couponPct: price.couponPct,
      ...(price.couponFlat > 0 ? { couponFlat: price.couponFlat } : {}),
      couponAmt: price.couponAmt,
      total: price.total,
    },
    attribution,
    razorpay: { orderId: rzpOrder.id },
    fulfilment: { status: 'new' },
    createdAt: now,
    updatedAt: now,
  };
  await (await ordersCol()).insertOne(doc);

  return {
    publicId,
    razorpayOrderId: rzpOrder.id,
    amount: price.total,
    keyId: getRazorpayConfig().keyId,
  };
}

/**
 * Idempotent: only the first transition to "paid" counts the coupon use and issues the invoice number.
 * `payment` is how the customer paid (from Razorpay), kept for the invoice.
 */
export async function markOrderPaid(
  filter: { publicId: string } | { 'razorpay.orderId': string },
  paymentId: string,
  payment?: { method: string; label: string },
) {
  const col = await ordersCol();
  const now = new Date();
  const updated = await col.findOneAndUpdate(
    { ...filter, status: { $ne: 'paid' } },
    {
      $set: {
        status: 'paid',
        'razorpay.paymentId': paymentId,
        paidAt: now,
        updatedAt: now,
        ...(payment ? { payment } : {}),
      },
    },
    { returnDocument: 'after' },
  );
  if (updated) {
    if (updated.pricing.couponCode) await recordCouponUse(updated.pricing.couponCode);
    try {
      return await ensureInvoice(updated);
    } catch (err) {
      // The payment is confirmed either way; the invoice number is assigned on first download instead.
      console.error('[invoice] could not assign an invoice number', err);
      return updated;
    }
  }
  return col.findOne(filter);
}

export async function getOrderByPublicId(publicId: string) {
  return (await ordersCol()).findOne({ publicId });
}

/** Minimal, non-sensitive view for the thank-you page. */
export function toPublicOrder(o: OrderDoc) {
  return {
    publicId: o.publicId,
    status: o.status,
    firstName: o.customer.name.split(' ')[0],
    hasEmail: Boolean(o.customer.email),
    qty: o.qty,
    amount: o.pricing.total,
    paymentId: o.status === 'paid' ? (o.razorpay.paymentId ?? null) : null,
  };
}
