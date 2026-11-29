import 'server-only';
import { countersCol, ordersCol } from '@/server/models/collections';
import type { OrderDoc } from '@/server/models/types';
import { financialYear, formatInvoiceNumber } from '@/lib/invoice-number';
import { buildInvoicePdf } from '@/server/invoice/pdf';

/**
 * Gives a paid order its invoice number, once. The number comes from a counter that runs in
 * sequence within each financial year, so numbers are never reused. Safe to call again: an order
 * that already has a number is returned as it is. Called when an order is marked paid, and again
 * when an invoice is requested for an older paid order that never got one.
 */
export async function ensureInvoice(order: OrderDoc): Promise<OrderDoc> {
  if (order.status !== 'paid') return order;
  if (order.invoice?.number) return order;

  const col = await ordersCol();
  // Another request may have just assigned it; check before using up a number.
  const fresh = await col.findOne({ publicId: order.publicId });
  if (fresh?.invoice?.number) return fresh;

  const issuedAt = order.paidAt ?? new Date();
  const counterId = `invoice-${financialYear(issuedAt)}`;
  const counter = await (
    await countersCol()
  ).findOneAndUpdate({ _id: counterId }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' });
  const number = formatInvoiceNumber(counterId.replace('invoice-', ''), counter?.seq ?? 1);

  const updated = await col.findOneAndUpdate(
    { publicId: order.publicId, 'invoice.number': { $exists: false } },
    { $set: { invoice: { number, issuedAt } } },
    { returnDocument: 'after' },
  );
  if (updated) return updated;
  // Lost a race after taking a number; use whichever number won.
  return (await col.findOne({ publicId: order.publicId })) ?? order;
}

/** The invoice as a PDF file, assigning its number first if needed. */
export async function renderInvoice(order: OrderDoc): Promise<{ filename: string; content: Buffer; number: string }> {
  const withNumber = await ensureInvoice(order);
  if (!withNumber.invoice?.number) throw new Error('Invoice number could not be assigned');
  const number = withNumber.invoice.number;
  return {
    number,
    filename: `breathEN-invoice-${number.replace(/[^A-Za-z0-9-]+/g, '-')}.pdf`,
    content: Buffer.from(await buildInvoicePdf(withNumber)),
  };
}
