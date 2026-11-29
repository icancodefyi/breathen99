import { packDisplay } from '@/config/pricing';

export interface PackPrice {
  qty: number;
  price: number;
}

/** The live price list: the MRP per can and the price of each pack. */
export interface PriceTable {
  mrpPrice: number;
  packs: PackPrice[];
}

export interface PriceBreakdown {
  /** Value of the cans at the single-can price (qty × the 1-can pack price). */
  base: number;
  /** The pack price charged for these cans. */
  packPrice: number;
  /** base − packPrice. Positive means the pack saves money versus singles; negative means it costs more. */
  bulkAmt: number;
  /** Whole-percent version of bulkAmt, rounded toward zero. */
  bulkPct: number;
  couponPct: number;
  couponAmt: number;
  total: number;
  qty: number;
  label: string;
}

/** Price of a single can, from the 1-can pack. */
export function singleCanPrice(table: PriceTable): number {
  return table.packs.find((p) => p.qty === 1)?.price ?? 0;
}

export function getPack(table: PriceTable, qty: number): PackPrice | undefined {
  return table.packs.find((p) => p.qty === qty);
}

/** Single source of truth for price math. The server uses it for orders; the UI only displays it. All amounts are whole rupees. */
export function calcPrices(table: PriceTable, qty: number, couponPct = 0): PriceBreakdown {
  const pack = getPack(table, qty);
  if (!pack) throw new Error(`Unsupported pack quantity: ${qty}`);
  const base = singleCanPrice(table) * qty;
  const bulkAmt = base - pack.price;
  const bulkPct = base > 0 ? Math.trunc((bulkAmt * 100) / base) : 0;
  const couponAmt = couponPct > 0 ? Math.round((pack.price * couponPct) / 100) : 0;
  return {
    base,
    packPrice: pack.price,
    bulkAmt,
    bulkPct,
    couponPct,
    couponAmt,
    total: pack.price - couponAmt,
    qty,
    label: packDisplay[qty]?.label ?? `${qty} cans`,
  };
}

/** Price of one can inside a pack, rounded to whole rupees. */
export function perCan(pack: PackPrice): number {
  return Math.round(pack.price / pack.qty);
}
