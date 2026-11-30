import { z } from 'zod';
import { FULFILMENT_STATUSES } from '@/server/models/types';
import { PACK_QTYS } from '@/config/pricing';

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
  source: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

export type OrderFilters = z.infer<typeof orderFiltersSchema>;

const couponCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9_-]{2,30}$/, 'Use 2–30 letters, numbers, - or _');

const couponName = z.string().trim().max(80).optional();
const discount = z.number().int().min(1).max(90);
const usageLimit = z.number().int().min(1).max(1_000_000).nullable();
const expiresOn = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a valid date')
  .nullable();

/** Which pack a coupon works on: one of the pack sizes, or null for every pack. */
const couponPackQty = z
  .number()
  .int()
  .refine((q) => (PACK_QTYS as readonly number[]).includes(q), 'Pick a pack')
  .nullable();

/** A flat rupee discount: between ₹1 and ₹100,000 off. */
const discountRupees = z.number().int().min(1).max(100_000);

/**
 * A coupon created in the admin panel. It is either a percentage or a flat rupee amount.
 * Expiry is a calendar date in India, end of that day.
 */
export const couponCreateSchema = z
  .object({
    code: couponCode,
    name: couponName,
    discountType: z.enum(['percent', 'flat']).default('percent'),
    discountPct: discount.optional(),
    discountRupees: discountRupees.optional(),
    packQty: couponPackQty.optional().default(null),
    usageLimit,
    expiresOn,
  })
  .refine((v) => (v.discountType === 'flat' ? v.discountRupees != null : v.discountPct != null), {
    message: 'Enter the discount amount',
  });

/** Any subset of a coupon's editable fields. The code never changes. */
export const couponUpdateSchema = z
  .object({
    active: z.boolean().optional(),
    name: z.string().trim().min(1).max(80).optional(),
    discountPct: discount.optional(),
    discountRupees: discountRupees.optional(),
    packQty: couponPackQty.optional(),
    usageLimit,
    expiresOn,
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to change.');

export const couponCodeParamSchema = z.string().regex(/^[A-Z0-9_-]{2,30}$/);

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9-]{0,38}[a-z0-9]$/, 'Use 2–40 letters, numbers or dashes for the link name');

/** A creator: the link name (in /c/<slug>), who they are, and their coupon. */
export const creatorCreateSchema = z.object({
  slug,
  name: z.string().trim().min(2, 'Enter the creator name').max(80),
  handle: z
    .string()
    .trim()
    .max(60)
    .transform((v) => v.replace(/^@/, ''))
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  couponCode: couponCode.optional(),
  discountPct: discount,
  usageLimit,
  expiresOn,
});

export const creatorUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    handle: z
      .string()
      .trim()
      .max(60)
      .transform((v) => v.replace(/^@/, ''))
      .transform((v) => (v === '' ? null : v))
      .nullable(),
    active: z.boolean(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to change.');

export const creatorSlugParamSchema = z.string().regex(/^[a-z0-9][a-z0-9-]{0,38}[a-z0-9]$/);

const money = z.number().int().min(1).max(1_000_000);

/** Admin price edit: each pack size has its own MRP and selling price. */
export const pricingSchema = z.object({
  packs: z
    .array(z.object({ qty: z.number().int(), mrp: money, price: money }))
    .length(4)
    .refine(
      (packs) => [1, 2, 3, 6].every((q) => packs.some((p) => p.qty === q)),
      'Prices must cover the 1, 2, 3 and 6 can packs.',
    ),
});

const tag = (min: number, max: number, msg: string) =>
  z
    .string()
    .trim()
    .toLowerCase()
    .min(min, msg)
    .max(max, msg)
    .regex(/^[a-z0-9._ -]+$/, msg);

/** An admin-made tracking link. The short link name (slug) is generated, not typed. */
export const trackingLinkCreateSchema = z.object({
  name: z.string().trim().min(2, 'Give the link a name').max(80),
  platform: tag(2, 40, 'Use letters, numbers, spaces, dots or dashes'),
  utmSource: tag(2, 60, 'Use letters, numbers, dots, dashes or underscores'),
  utmMedium: tag(0, 60, 'Use letters, numbers, dots, dashes or underscores')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  utmCampaign: tag(0, 60, 'Use letters, numbers, dots, dashes or underscores')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  destination: z.enum(['home', 'checkout']),
});

export const trackingLinkUpdateSchema = z
  .object({ active: z.boolean().optional(), name: z.string().trim().min(2).max(80).optional() })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to change.');

export const trackingSlugParamSchema = z.string().regex(/^[a-z0-9]{6,12}$/);

/** The team addresses that receive order alerts and contact messages. */
export const notificationRecipientsSchema = z.object({
  emails: z
    .array(z.string().trim().toLowerCase().email('One of the addresses is not valid').max(200))
    .max(20, 'Use up to 20 addresses.'),
});
