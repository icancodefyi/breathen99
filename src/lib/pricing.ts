import { packDisplay } from '@/config/pricing';

export interface PackPrice {
  qty: number;
  /** The MRP of this pack: the reference price every discount is worked out from. */
  mrp: number;
  /** The standard discount off the MRP, in whole percent (e.g. 25). */
  discountPct: number;
  /** False when the admin has marked this pack out of stock. Missing means in stock. */
  inStock?: boolean;
}

/** The live price list: one entry per pack size. */
export interface PriceTable {
  packs: PackPrice[];
}

export interface PriceBreakdown {
  /** The MRP of the pack. */
  mrpTotal: number;
  /** The standard discount off the MRP, in rupees. */
  standardAmt: number;
  /** MRP less the standard discount: the standard price, before any coupon. */
  packPrice: number;
  /** The flat rupee amount off the MRP, when the coupon is a flat one (0 otherwise). */
  couponFlat: number;
  /** The rupee price set by a fixed-price coupon for this pack, or null. */
  couponFixed: number | null;
  couponPct: number;
  /**
   * The extra discount the coupon gives over the standard discount, in rupees. 0 when the coupon is not
   * bigger than the standard discount, so a weaker code never raises the price.
   */
  couponAmt: number;
  total: number;
  qty: number;
  label: string;
}

export function getPack(table: PriceTable, qty: number): PackPrice | undefined {
  return table.packs.find((p) => p.qty === qty);
}

/** The standard price of a pack: its MRP less the standard discount. */
export function standardPriceOf(pack: PackPrice): number {
  return pack.mrp - Math.round((pack.mrp * pack.discountPct) / 100);
}

/**
 * Single source of truth for price math. The server uses it for orders; the UI only displays it. All amounts are whole rupees.
 * Everything is taken off the MRP. A coupon is either a percentage (`couponPct`) or a flat rupee amount
 * (`couponFlat`); a flat amount never takes more than the MRP.
 */
export function calcPrices(
  table: PriceTable,
  qty: number,
  couponPct = 0,
  couponFlat = 0,
  couponFixed: number | null = null,
): PriceBreakdown {
  const pack = getPack(table, qty);
  if (!pack) throw new Error(`Unsupported pack quantity: ${qty}`);
  const mrp = pack.mrp;
  const standardAmt = Math.round((mrp * pack.discountPct) / 100);
  const packPrice = mrp - standardAmt;
  const flat = couponFlat > 0 ? Math.min(Math.round(couponFlat), mrp) : 0;
  // A fixed-price coupon sets the price of this pack directly; the discount is whatever is left off the MRP.
  const fixedDisc = couponFixed != null && couponFixed > 0 ? Math.max(0, mrp - Math.round(couponFixed)) : 0;
  const couponDisc =
    fixedDisc > 0 ? fixedDisc : flat > 0 ? flat : couponPct > 0 ? Math.round((mrp * couponPct) / 100) : 0;
  const couponAmt = Math.max(0, couponDisc - standardAmt);
  return {
    mrpTotal: mrp,
    standardAmt,
    packPrice,
    couponPct: flat > 0 ? 0 : couponPct,
    couponFlat: flat,
    couponFixed: fixedDisc > 0 ? mrp - fixedDisc : null,
    couponAmt,
    total: packPrice - couponAmt,
    qty,
    label: packDisplay[qty]?.label ?? `${qty} cans`,
  };
}

/** How a coupon's discount reads to people: "10% off" or "₹100 off". */
export function couponDiscountLabel(pct: number, flat = 0): string {
  return flat > 0 ? `₹${flat.toLocaleString('en-IN')} off` : `${pct}% off`;
}

/** What each can size gets from a per-can coupon: "1 can 30% · 2 cans ₹100 off · 6 cans ₹400 off". */
export function packOffersLabel(offers: { qty: number; type: 'percent' | 'flat'; value: number }[]): string {
  const name: Record<number, string> = { 1: '1 can', 2: '2 cans', 6: '6 cans' };
  return [...offers]
    .sort((a, b) => a.qty - b.qty)
    .map(
      (o) =>
        `${name[o.qty] ?? `${o.qty} cans`} ${o.type === 'flat' ? `₹${o.value.toLocaleString('en-IN')} off` : `${o.value}%`}`,
    )
    .join(' · ');
}

/** The prices a fixed-price coupon sets: "1 can ₹625 · 2 cans ₹1,200 · 6 cans ₹3,100". */
export function fixedPricesLabel(fixed: { qty: number; price: number }[]): string {
  const name: Record<number, string> = { 1: '1 can', 2: '2 cans', 6: '6 cans' };
  return [...fixed]
    .sort((a, b) => a.qty - b.qty)
    .map((f) => `${name[f.qty] ?? `${f.qty} cans`} ₹${f.price.toLocaleString('en-IN')}`)
    .join(' · ');
}
