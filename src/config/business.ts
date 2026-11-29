import { legal } from './legal';
import { siteConfig } from './site';

/**
 * What the invoice prints about the seller. The business identity (name, address, GSTIN, contact) comes
 * from src/config/legal.ts, so it is edited in one place and the legal pages, emails and invoices agree.
 * Anything empty there is left off the invoice: nothing is invented or guessed.
 *
 * GST: with no GSTIN in legal.ts the document is titled "Invoice" and prices are shown as inclusive of
 * all taxes. Once a GSTIN is set and `gstRatePct` below is filled in, it becomes a "Tax invoice" and
 * the GST included in the price is split out (CGST + SGST when the customer is in `state`, else IGST).
 */
export const business = {
  legalName: legal.entityName as string,
  /** One entry per printed line. */
  addressLines: [legal.address] as string[],
  gstin: legal.gstin as string,
  email: legal.email as string,
  phone: legal.phone as string,
  website: siteConfig.url.replace(/^https?:\/\//, ''),

  /** The seller's registered state, e.g. 'Maharashtra'. Decides CGST + SGST versus IGST. Fill in with the GSTIN. */
  state: '',
  /** GST rate already included in the selling price, in percent, e.g. 18. 0 = no split is shown. */
  gstRatePct: 0,
  /** HSN code printed under the product, e.g. '2804'. Left off when empty. */
  hsn: '',
};
