import type { Customer } from '@/lib/validation/order';
import type { Attribution } from '@/lib/attribution';

export type OrderStatus = 'created' | 'paid' | 'failed';
export type FulfilmentStatus = 'new' | 'shipped' | 'delivered' | 'cancelled';
export const FULFILMENT_STATUSES: readonly FulfilmentStatus[] = ['new', 'shipped', 'delivered', 'cancelled'];

export interface OrderDoc {
  publicId: string;
  status: OrderStatus;
  customer: Customer;
  qty: number;
  pricing: {
    /** The pack price charged before any coupon. */
    packPrice: number;
    /** The MRP of the pack. Absent on orders made before MRP was stored. */
    mrpTotal?: number;
    /** Older orders only: the bulk-saving figures used to be stored. */
    base?: number;
    bulkPct?: number;
    bulkAmt?: number;
    couponCode: string | null;
    couponPct: number;
    /** The flat rupee amount off, for a flat coupon. Absent on older orders and on percentage coupons. */
    couponFlat?: number;
    couponAmt: number;
    total: number;
  };
  /** Set for business orders: the company that is billed. The delivery address stays in `customer`. */
  business?: {
    companyName: string;
    gstin: string | null;
    billing: { address: string; city: string; state: string; pin: string };
  };
  /** Creator and UTM tags the order came in with. Absent on orders made before tracking existed. */
  attribution?: Attribution;
  razorpay: { orderId: string; paymentId?: string };
  /** How the customer paid, taken from Razorpay when the payment is confirmed. Masked; no full card numbers. */
  payment?: { method: string; label: string };
  /** Assigned once, when the order is paid. Numbers run in sequence within each financial year. */
  invoice?: { number: string; issuedAt: Date };
  createdAt: Date;
  updatedAt: Date;
  paidAt?: Date;
  /** Set atomically when each email is claimed for sending, so it goes out exactly once. */
  emails?: {
    confirmationAt?: Date;
    alertAt?: Date;
    shippedAt?: Date;
    deliveredAt?: Date;
    cancelledAt?: Date;
  };
  fulfilment?: { status: FulfilmentStatus; note?: string; updatedAt?: Date };
}

export interface CouponDoc {
  code: string;
  /** A name for the admin list, e.g. "Summer sale" or "Riya – Instagram". */
  name?: string | null;
  /** "percent" (the default, also for older coupons), "flat" (a rupee amount off the MRP) or "fixed" (a set price per pack). */
  discountType?: 'percent' | 'flat' | 'fixed';
  discountPct: number;
  /** The flat rupee amount off, for a flat coupon. */
  discountRupees?: number | null;
  /** The price of each pack under a fixed-price coupon, e.g. [{ qty: 1, price: 625 }]. */
  fixedPrices?: { qty: number; price: number }[] | null;
  /** A percentage off the MRP for each pack, e.g. [{ qty: 1, pct: 30 }]. Set for per-can percentage coupons. */
  packOffers?: { qty: number; type: 'percent' | 'flat'; value: number }[] | null;
  /** Which pack the coupon works on: a pack size (1, 2, 3 or 6), or null for every pack. Missing on older coupons (= every pack). */
  packQty?: number | null;
  active: boolean;
  expiresAt?: Date | null;
  usageLimit?: number | null;
  usedCount: number;
  /** Set when the coupon belongs to a creator. */
  creatorSlug?: string | null;
  createdAt: Date;
  updatedAt?: Date;
}

export interface CreatorDoc {
  slug: string;
  name: string;
  handle: string | null;
  couponCode: string;
  /** Where the creator's link leads: the checkout (default) or the homepage. */
  destination?: 'home' | 'checkout';
  /** The dashboard password as "salt:hash". Missing on older creators until their first sign-in. */
  passwordHash?: string;
  /** The same password, encrypted, so the admin can show it and send it to the creator. */
  passwordEnc?: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/** An admin-made tracking link for one channel (email, Instagram, Telegram, WhatsApp, ...). */
export interface TrackingLinkDoc {
  slug: string;
  name: string;
  /** Where it is posted, e.g. "Instagram" or "Email newsletter". Free text for reporting. */
  platform: string;
  utmSource: string;
  utmMedium: string | null;
  utmCampaign: string | null;
  destination: 'home' | 'checkout';
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/** One opening of a tracking link. No IP or personal data is stored. */
export interface TrackingVisitDoc {
  linkSlug: string;
  createdAt: Date;
}

/** One opening of a creator link. No IP or personal data is stored. */
export interface VisitDoc {
  creatorSlug: string;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  createdAt: Date;
}

/** The one settings document that holds the live price list (_id 'pricing'). */
export interface PricingDoc {
  _id: 'pricing';
  /** Older documents have a single per-can mrpPrice and a selling price on each pack. Both are ignored now. */
  mrpPrice?: number;
  packs: { qty: number; mrp?: number; discountPct?: number; price?: number; inStock?: boolean }[];
  updatedAt: Date;
  updatedBy: string;
}

/** A running count, e.g. the invoice sequence for one financial year (_id 'invoice-2025-26'). */
export interface CounterDoc {
  _id: string;
  seq: number;
}

export interface RateLimitDoc {
  _id: string;
  count: number;
  expiresAt: Date;
}
