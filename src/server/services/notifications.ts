import 'server-only';
import { ordersCol } from '@/server/models/collections';
import type { OrderDoc } from '@/server/models/types';
import {
  newOrderAlertEmail,
  orderConfirmationEmail,
  orderStatusEmail,
  type StatusEmailStatus,
} from '@/server/emails/templates';
import { isEmailConfigured, sendEmail, type EmailMessage } from './email';
import { getNotificationRecipients } from './notification-recipients';
import { renderInvoice } from './invoices';

type EmailKey = 'confirmationAt' | 'alertAt' | 'shippedAt' | 'deliveredAt' | 'cancelledAt';

/**
 * Claims the right to send one email for a paid order (atomic, so the payment
 * payment confirmation paths racing each other can never double-send), sends
 * it, and releases the claim if sending fails so a later attempt can retry.
 */
async function claimAndSend(
  publicId: string,
  key: EmailKey,
  build: (order: OrderDoc) => EmailMessage | Promise<EmailMessage>,
) {
  const col = await ordersCol();
  const field = `emails.${key}` as const;
  const order = await col.findOneAndUpdate(
    { publicId, status: 'paid', [field]: { $exists: false } },
    { $set: { [field]: new Date() } },
    { returnDocument: 'after' },
  );
  if (!order) return; // not paid yet, or already sent

  try {
    await sendEmail(await build(order));
  } catch (err) {
    console.error(`[email] ${key} failed for order ${publicId}`, err);
    await col.updateOne({ publicId }, { $unset: { [field]: '' } });
  }
}

/** The confirmation email with the invoice attached. If the invoice cannot be made, the email still goes out without it. */
async function confirmationWithInvoice(order: OrderDoc): Promise<EmailMessage> {
  try {
    const invoice = await renderInvoice(order);
    return {
      ...orderConfirmationEmail(order, { invoiceAttached: true }),
      attachments: [{ filename: invoice.filename, content: invoice.content, contentType: 'application/pdf' }],
    };
  } catch (err) {
    console.error(`[email] invoice for order ${order.publicId} could not be attached`, err);
    return orderConfirmationEmail(order, { invoiceAttached: false });
  }
}

const STATUS_KEY: Record<StatusEmailStatus, EmailKey> = {
  shipped: 'shippedAt',
  delivered: 'deliveredAt',
  cancelled: 'cancelledAt',
};

/**
 * Tells the customer their order has shipped, been delivered, or been cancelled. Each status is emailed
 * at most once per order, even if the status is changed back and forth. No email if the customer gave none.
 */
export async function sendFulfilmentEmailOnce(publicId: string, status: StatusEmailStatus, courierNote?: string) {
  try {
    if (!isEmailConfigured()) return;
    const order = await (await ordersCol()).findOne({ publicId, status: 'paid' });
    if (!order?.customer.email) return;
    await claimAndSend(publicId, STATUS_KEY[status], (o) => orderStatusEmail(o, status, { courierNote }));
  } catch (err) {
    console.error('[email] status email failed', err);
  }
}

/**
 * The founder alert, sent as one email per address. A bad or unreachable address then cannot stop the
 * others from getting it, and each failure is logged. The alert is only released for a retry if every send failed.
 */
async function alertEachRecipient(publicId: string, recipients: string[]) {
  const col = await ordersCol();
  const order = await col.findOneAndUpdate(
    { publicId, status: 'paid', 'emails.alertAt': { $exists: false } },
    { $set: { 'emails.alertAt': new Date() } },
    { returnDocument: 'after' },
  );
  if (!order) return; // not paid yet, or already sent

  const results = await Promise.allSettled(recipients.map((to) => sendEmail(newOrderAlertEmail(order, [to]))));
  results.forEach((r, i) => {
    if (r.status === 'rejected')
      console.error(`[email] order alert to ${recipients[i]} failed for order ${publicId}`, r.reason);
  });
  if (results.every((r) => r.status === 'rejected')) {
    await col.updateOne({ publicId }, { $unset: { 'emails.alertAt': '' } });
  }
}

/** Send the customer confirmation and the founder alert, each at most once. Never throws. */
export async function sendOrderEmailsOnce(publicId: string) {
  try {
    if (!isEmailConfigured()) {
      console.warn('[email] GMAIL_USER / GMAIL_APP_PASSWORD not set; skipping order emails');
      return;
    }
    // Customers can leave the email blank; then there is no confirmation to send.
    const order = await (await ordersCol()).findOne({ publicId, status: 'paid' });
    if (order?.customer.email) await claimAndSend(publicId, 'confirmationAt', confirmationWithInvoice);

    const recipients = await getNotificationRecipients();
    if (recipients.length > 0) await alertEachRecipient(publicId, recipients);
  } catch (err) {
    console.error('[email] unexpected failure', err);
  }
}
