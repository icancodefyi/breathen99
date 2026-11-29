import type { Customer } from '@/lib/validation/order';

export type OrderStatus = 'created' | 'paid' | 'failed';
export type FulfilmentStatus = 'new' | 'shipped' | 'delivered' | 'cancelled';
export const FULFILMENT_STATUSES: readonly FulfilmentStatus[] = ['new', 'shipped', 'delivered', 'cancelled'];

export interface OrderDoc {
  publicId: string;
  status: OrderStatus;
  customer: Customer;
  qty: number;
  pricing: {
    /** qty × single-can price, before the pack discount. */
    base: number;
    /** The pack price charged before any coupon. */
    packPrice: number;
    bulkPct: number;
    bulkAmt: number;
    couponCode: string | null;
    couponPct: number;
    couponAmt: number;
    total: number;
  };
  razorpay: { orderId: string; paymentId?: string };
  createdAt: Date;
  updatedAt: Date;
  paidAt?: Date;
  /** Set atomically when each email is claimed for sending, so it goes out exactly once. */
  emails?: { confirmationAt?: Date; alertAt?: Date };
  fulfilment?: { status: FulfilmentStatus; note?: string; updatedAt?: Date };
}

export interface CouponDoc {
  code: string;
  discountPct: number;
  active: boolean;
  expiresAt?: Date | null;
  usageLimit?: number | null;
  usedCount: number;
  createdAt: Date;
}

/** The one settings document that holds the live price list (_id 'pricing'). */
export interface PricingDoc {
  _id: 'pricing';
  mrpPrice: number;
  packs: { qty: number; price: number }[];
  updatedAt: Date;
  updatedBy: string;
}

export interface RateLimitDoc {
  _id: string;
  count: number;
  expiresAt: Date;
}
