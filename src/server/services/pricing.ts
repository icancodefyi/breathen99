import 'server-only';
import { packDisplay, pricingDefaults, PACK_QTYS } from '@/config/pricing';
import { settingsCol } from '@/server/models/collections';
import { standardPriceOf, type PriceTable } from '@/lib/pricing';

/** The live price list. Falls back to the built-in defaults until an admin saves prices. */
export async function getPriceTable(): Promise<PriceTable> {
  const doc = await (await settingsCol()).findOne({ _id: 'pricing' });
  const defaults = pricingDefaults.packs;
  if (!doc) return { packs: defaults.map((p) => ({ ...p })) };
  return {
    packs: PACK_QTYS.map((qty) => {
      const saved = doc.packs.find((p) => p.qty === qty);
      const fallback = defaults.find((p) => p.qty === qty)!;
      return {
        qty,
        mrp: saved?.mrp ?? fallback.mrp,
        discountPct: saved?.discountPct ?? fallback.discountPct,
        inStock: saved?.inStock ?? true,
      };
    }),
  };
}

/** What the storefront shows: each pack's MRP, standard discount and standard price, plus its label and photo. */
export async function getStorefrontPricing() {
  return storefrontFrom(await getPriceTable());
}

function storefrontFrom(table: PriceTable) {
  return {
    packs: PACK_QTYS.map((qty) => {
      const pack = table.packs.find((p) => p.qty === qty)!;
      return {
        qty,
        mrp: pack.mrp,
        discountPct: pack.discountPct,
        inStock: pack.inStock !== false,
        price: standardPriceOf(pack),
        label: packDisplay[qty].label,
        image: packDisplay[qty].image,
      };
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
  if (process.env.NEXT_PHASE === 'phase-production-build') return storefrontFrom(defaultTable());
  try {
    return await getStorefrontPricing();
  } catch {
    return storefrontFrom(defaultTable());
  }
}

function defaultTable(): PriceTable {
  return { packs: pricingDefaults.packs.map((p) => ({ ...p })) };
}

/** Admin save. The pack sizes are fixed; each pack's MRP and standard discount can change. Old price fields are removed. */
export async function savePriceTable(table: PriceTable, updatedBy: string) {
  const col = await settingsCol();
  await col.updateOne(
    { _id: 'pricing' },
    {
      $set: {
        packs: table.packs.map((p) => ({
          qty: p.qty,
          mrp: p.mrp,
          discountPct: p.discountPct,
          inStock: p.inStock !== false,
        })),
        updatedAt: new Date(),
        updatedBy,
      },
      $unset: { mrpPrice: '' },
    },
    { upsert: true },
  );
}
