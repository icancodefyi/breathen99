import 'server-only';
import { packDisplay, pricingDefaults, PACK_QTYS } from '@/config/pricing';
import { settingsCol } from '@/server/models/collections';
import type { PriceTable } from '@/lib/pricing';

/** The live price list. Falls back to the built-in defaults until an admin saves prices. */
export async function getPriceTable(): Promise<PriceTable> {
  const doc = await (await settingsCol()).findOne({ _id: 'pricing' });
  if (!doc) return { mrpPrice: pricingDefaults.mrpPrice, packs: [...pricingDefaults.packs] };
  return { mrpPrice: doc.mrpPrice, packs: doc.packs.map((p) => ({ qty: p.qty, price: p.price })) };
}

/** What the storefront shows: prices plus each pack's label and photo. */
export async function getStorefrontPricing() {
  const table = await getPriceTable();
  return {
    mrpPrice: table.mrpPrice,
    packs: PACK_QTYS.map((qty) => {
      const pack = table.packs.find((p) => p.qty === qty)!;
      return { qty, price: pack.price, label: packDisplay[qty].label, image: packDisplay[qty].image };
    }),
  };
}

/** Admin save. The pack sizes are fixed; only the prices and the MRP can change. */
export async function savePriceTable(table: PriceTable, updatedBy: string) {
  const col = await settingsCol();
  await col.updateOne(
    { _id: 'pricing' },
    { $set: { mrpPrice: table.mrpPrice, packs: table.packs, updatedAt: new Date(), updatedBy } },
    { upsert: true },
  );
}
