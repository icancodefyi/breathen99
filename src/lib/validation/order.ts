import { z } from 'zod';
import { INDIAN_STATES } from '@/config/states';
import { PACK_QTYS } from '@/config/pricing';

const packQtys: readonly number[] = PACK_QTYS;

const trimmed = (min: number, max: number, msg: string) => z.string().trim().min(min, msg).max(max, msg);

export const customerSchema = z.object({
  name: trimmed(2, 100, 'Please enter your full name'),
  phone: z
    .string()
    .transform((v) => v.replace(/[\s-]/g, ''))
    .pipe(z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit number')),
  // Optional: a blank field is stored as no email at all.
  email: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().trim().toLowerCase().email('Please enter a valid email address').max(200).optional(),
  ),
  address: trimmed(10, 300, 'Please enter your delivery address'),
  city: trimmed(2, 80, 'Please enter your city'),
  pin: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter a valid 6-digit PIN'),
  state: z.enum(INDIAN_STATES, { message: 'Please select your state' }),
});

export const couponCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9_-]{2,30}$/, 'Invalid coupon code');

/** Company details for a business order. Billing address is required; GSTIN is optional. */
export const businessSchema = z.object({
  companyName: trimmed(2, 120, 'Please enter the company name'),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .transform((v) => (v === '' ? null : v))
    .pipe(
      z
        .string()
        .regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/, 'Enter a valid 15-character GSTIN')
        .nullable(),
    ),
  billing: z.object({
    address: trimmed(10, 300, 'Please enter the billing address'),
    city: trimmed(2, 80, 'Please enter the billing city'),
    state: z.enum(INDIAN_STATES, { message: 'Please select the billing state' }),
    pin: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'Enter a valid 6-digit PIN for billing'),
  }),
});

export const createOrderSchema = z.object({
  business: businessSchema.optional(),
  customer: customerSchema,
  qty: z
    .number()
    .int()
    .refine((q) => packQtys.includes(q), 'Please choose a pack'),
  couponCode: couponCodeSchema.optional().or(z.literal('').transform(() => undefined)),
});

export const validateCouponSchema = z.object({ code: couponCodeSchema });

export const verifyPaymentSchema = z.object({
  orderId: z.string().min(10).max(64),
  razorpay_order_id: z.string().min(1).max(64),
  razorpay_payment_id: z.string().min(1).max(64),
  razorpay_signature: z.string().min(1).max(256),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type Customer = z.infer<typeof customerSchema>;
export type BusinessDetails = z.infer<typeof businessSchema>;
