/**
 * Starting prices and the pack layout. The live prices are stored in MongoDB and edited from
 * the admin panel (/admin/pricing); this file is only the fallback used before they are saved.
 * The server prices every order, so the browser can never set a price.
 */
export const PACK_QTYS = [1, 2, 3, 6] as const;

export const pricingDefaults = {
  packs: [
    { qty: 1, mrp: 900, price: 495 },
    { qty: 2, mrp: 1800, price: 1215 },
    { qty: 3, mrp: 2700, price: 1640 },
    { qty: 6, mrp: 5400, price: 2700 },
  ],
} as const;

/** Display details for each pack. The prices above are the defaults; labels and photos are fixed here. */
export const packDisplay: Record<number, { label: string; image: string }> = {
  1: { label: '1 can', image: '/assets/brand/packs/pack-1.jpg' },
  2: { label: 'Pack of 2', image: '/assets/brand/packs/pack-2.jpg' },
  3: { label: 'Pack of 3', image: '/assets/brand/packs/pack-3.jpg' },
  6: { label: 'Pack of 6', image: '/assets/brand/packs/pack-6.jpg' },
};
