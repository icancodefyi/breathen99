import 'server-only';
import { ordersCol } from '@/server/models/collections';
import { fetchOrderPayments } from './razorpay';
import { markOrderPaid } from './orders';
import { sendOrderEmailsOnce } from './notifications';
import { describePayment } from '@/lib/payment-details';

const LOOKBACK_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ORDERS_PER_RUN = 200;

/**
 * Confirms orders the browser never reported back on. For each unpaid order from the last week,
 * we ask Razorpay for its payments and mark the order paid only when Razorpay shows a captured
 * payment for exactly the amount we priced. Runs on the server, on demand from the admin panel.
 */
export async function syncPendingPayments() {
  const col = await ordersCol();
  const pending = await col
    .find({ status: 'created', createdAt: { $gte: new Date(Date.now() - LOOKBACK_MS) } })
    .sort({ createdAt: -1 })
    .limit(MAX_ORDERS_PER_RUN)
    .toArray();

  let confirmed = 0;
  for (const order of pending) {
    const payments = await fetchOrderPayments(order.razorpay.orderId);
    const captured = payments.find(
      (p) => p.status === 'captured' && p.amount === order.pricing.total * 100 && p.currency === 'INR',
    );
    if (!captured) continue;

    const paid = await markOrderPaid({ publicId: order.publicId }, captured.id, describePayment(captured));
    if (paid?.status === 'paid' && paid.razorpay.paymentId === captured.id) {
      confirmed += 1;
      await sendOrderEmailsOnce(paid.publicId);
    }
  }
  return { checked: pending.length, confirmed };
}
