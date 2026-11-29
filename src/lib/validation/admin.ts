import { z } from 'zod';
import { FULFILMENT_STATUSES } from '@/server/models/types';

export const loginSchema = z.object({ password: z.string().min(1).max(200) });

export const fulfilmentSchema = z.object({
  status: z.enum(FULFILMENT_STATUSES as unknown as [string, ...string[]]),
  note: z.string().trim().max(500).optional(),
});

export const orderPublicIdSchema = z.string().regex(/^[a-f0-9]{32}$/);

/** Query-string filters shared by the admin list page and the CSV export. */
export const orderFiltersSchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(['all', 'paid', 'created', 'failed']).default('paid'),
  fulfilment: z.enum(['all', ...FULFILMENT_STATUSES] as [string, ...string[]]).default('all'),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

export type OrderFilters = z.infer<typeof orderFiltersSchema>;

const couponCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9_-]{2,30}$/, 'Use 2–30 letters, numbers, - or _');

/** A coupon created in the admin panel. Expiry is a calendar date in India, end of that day. */
export const couponCreateSchema = z.object({
  code: couponCode,
  discountPct: z.number().int().min(1).max(90),
  usageLimit: z.number().int().min(1).max(1_000_000).nullable(),
  expiresOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a valid date')
    .nullable(),
});

export const couponActiveSchema = z.object({ active: z.boolean() });

export const couponCodeParamSchema = z.string().regex(/^[A-Z0-9_-]{2,30}$/);

const price = z.number().int().min(1).max(1_000_000);

/** Admin price edit: one price per fixed pack size, plus the MRP per can. */
export const pricingSchema = z.object({
  mrpPrice: price,
  packs: z
    .array(z.object({ qty: z.number().int(), price }))
    .length(4)
    .refine(
      (packs) => [1, 2, 3, 6].every((q) => packs.some((p) => p.qty === q)),
      'Prices must cover the 1, 2, 3 and 6 can packs.',
    ),
});
