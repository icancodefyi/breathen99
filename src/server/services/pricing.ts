import 'server-only';
import { packDisplay, pricingDefaults, PACK_QTYS } from '@/config/pricing';
import { settingsCol } from '@/server/models/collections';
import type { PriceTable } from '@/lib/pricing';

/** The live price list. Falls back to the built-in defaults until an admin saves prices. */
export async function getPriceTable(): Promise<PriceTable> {
  const doc = await (await settingsCol()).findOne({ _id: 'pricing' });
  if (!doc) return { packs: pricingDefaults.packs.map((p) => ({ ...p })) };
  return {
    packs: doc.packs.map((p) => ({
      qty: p.qty,
      price: p.price,
      // Saved before each pack had its own MRP: the old per-can MRP times the cans.
      mrp: p.mrp ?? (doc.mrpPrice ?? pricingDefaults.packs[0].mrp) * p.qty,
    })),
  };
}

/** What the storefront shows: prices plus each pack's MRP, label and photo. */
export async function getStorefrontPricing() {
  const table = await getPriceTable();
  return {
    packs: PACK_QTYS.map((qty) => {
      const pack = table.packs.find((p) => p.qty === qty)!;
      return { qty, price: pack.price, mrp: pack.mrp, label: packDisplay[qty].label, image: packDisplay[qty].image };
    }),
  };
}

/**
 * Prices for pages that must never fail to render (the landing page). If the database cannot be
 * reached, the built-in defaults are shown instead of an error.
 */
export async function getPublicPricing() {
  // During `next build` there are no visitors and the database may be unreachable, so use the defaults.
  // Live prices are read on each visit once the site is running.
  if (process.env.NEXT_PHASE === 'phase-production-build') return defaultPublicPricing();
  try {
    return await getStorefrontPricing();
  } catch {
    return defaultPublicPricing();
  }
}

function defaultPublicPricing() {
  return {
    packs: PACK_QTYS.map((qty) => {
      const pack = pricingDefaults.packs.find((p) => p.qty === qty)!;
      return { qty, price: pack.price, mrp: pack.mrp, label: packDisplay[qty].label, image: packDisplay[qty].image };
    }),
  };
}

/** Admin save. The pack sizes are fixed; each pack's MRP and selling price can change. */
export async function savePriceTable(table: PriceTable, updatedBy: string) {
  const col = await settingsCol();
  await col.updateOne(
    { _id: 'pricing' },
    { $set: { packs: table.packs, updatedAt: new Date(), updatedBy }, $unset: { mrpPrice: '' } },
    { upsert: true },
  );
}
