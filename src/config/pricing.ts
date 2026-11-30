/**
 * Starting prices and the pack layout. The live MRP and standard discount for each pack are stored in
 * MongoDB and edited from the admin panel (/admin/pricing); this file is only the fallback used before
 * they are saved. The server prices every order, so the browser can never set a price.
 *
 * Every price is worked out from the MRP: the standard price is the MRP less the standard discount, and a
 * coupon discount is also taken off the MRP (it only adds to the standard discount when it is bigger).
 */
export const PACK_QTYS = [1, 2, 6] as const;

export const pricingDefaults = {
  packs: [
    { qty: 1, mrp: 900, discountPct: 25 },
    { qty: 2, mrp: 1800, discountPct: 30 },
    { qty: 6, mrp: 5400, discountPct: 40 },
  ],
} as const;

/** Display details for each pack. The prices above are the defaults; labels and photos are fixed here. */
export const packDisplay: Record<number, { label: string; image: string }> = {
  1: { label: '1 can', image: '/assets/brand/packs/pack-1.jpg' },
  2: { label: 'Pack of 2', image: '/assets/brand/packs/pack-2.jpg' },
  6: { label: 'Pack of 6', image: '/assets/brand/packs/pack-6.jpg' },
};
