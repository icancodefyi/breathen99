import { packDisplay } from '@/config/pricing';

export interface PackPrice {
  qty: number;
  /** What this pack sells for. */
  price: number;
  /** The MRP of this pack, shown crossed out. Set on its own for each pack. */
  mrp: number;
}

/** The live price list: one entry per pack size. */
export interface PriceTable {
  packs: PackPrice[];
}

export interface PriceBreakdown {
  /** Value of the cans at the single-can price (qty × the 1-can pack price). */
  base: number;
  /** The MRP of this pack, as set in the admin. */
  mrpTotal: number;
  /** The pack price charged for these cans. */
  packPrice: number;
  /** base − packPrice. Positive means the pack saves money versus singles; negative means it costs more. */
  bulkAmt: number;
  /** Whole-percent version of bulkAmt, rounded toward zero. */
  bulkPct: number;
  couponPct: number;
  /** The flat rupee amount off, when the coupon is a flat one (0 otherwise). */
  couponFlat: number;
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

/**
 * Single source of truth for price math. The server uses it for orders; the UI only displays it. All amounts are whole rupees.
 * A coupon is either a percentage (`couponPct`) or a flat rupee amount (`couponFlat`). A flat amount never takes more than the pack price.
 */
export function calcPrices(table: PriceTable, qty: number, couponPct = 0, couponFlat = 0): PriceBreakdown {
  const pack = getPack(table, qty);
  if (!pack) throw new Error(`Unsupported pack quantity: ${qty}`);
  const base = singleCanPrice(table) * qty;
  const bulkAmt = base - pack.price;
  const bulkPct = base > 0 ? Math.trunc((bulkAmt * 100) / base) : 0;
  const flat = couponFlat > 0 ? Math.min(Math.round(couponFlat), pack.price) : 0;
  const couponAmt = flat > 0 ? flat : couponPct > 0 ? Math.round((pack.price * couponPct) / 100) : 0;
  return {
    base,
    mrpTotal: pack.mrp,
    packPrice: pack.price,
    bulkAmt,
    bulkPct,
    couponPct: flat > 0 ? 0 : couponPct,
    couponFlat: flat,
    couponAmt,
    total: pack.price - couponAmt,
    qty,
    label: packDisplay[qty]?.label ?? `${qty} cans`,
  };
}

/** How a coupon's discount reads to people: "10% off" or "₹100 off". */
export function couponDiscountLabel(pct: number, flat = 0): string {
  return flat > 0 ? `₹${flat.toLocaleString('en-IN')} off` : `${pct}% off`;
}

/** Price of one can inside a pack, rounded to whole rupees. */
export function perCan(pack: PackPrice): number {
  return Math.round(pack.price / pack.qty);
}

/** How much a pack saves against its MRP. Never negative. */
export function packDiscount(pack: PackPrice): { amount: number; pct: number } {
  const amount = Math.max(0, pack.mrp - pack.price);
  const pct = pack.mrp > 0 ? Math.round((amount / pack.mrp) * 100) : 0;
  return { amount, pct };
}
