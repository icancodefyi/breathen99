import { clientIp, handleError, HttpError, json, parseBody } from '@/lib/http';
import { verifyPaymentSchema } from '@/lib/validation/order';
import { verifyPaymentSignature } from '@/lib/razorpay-signature';
import { enforceRateLimit } from '@/server/services/rate-limit';
import { getOrderByPublicId, markOrderPaid, toPublicOrder } from '@/server/services/orders';
import { fetchPayment, getRazorpayConfig } from '@/server/services/razorpay';
import { sendOrderEmailsOnce } from '@/server/services/notifications';
import { runAfter } from '@/lib/after';
import { describePayment } from '@/lib/payment-details';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    await enforceRateLimit(`verify:${clientIp(req)}`, 20, 600);
    const body = await parseBody(req, verifyPaymentSchema);

    const order = await getOrderByPublicId(body.orderId);
    if (!order || order.razorpay.orderId !== body.razorpay_order_id) {
      throw new HttpError(404, 'Order not found.');
    }

    const { keySecret } = getRazorpayConfig();
    if (!verifyPaymentSignature(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature, keySecret)) {
      throw new HttpError(400, 'Payment verification failed.', 'bad_signature');
    }

    // The signature proves Razorpay signed this payment. Also confirm with Razorpay that it was
    // captured for this order and for exactly the amount we priced.
    const payment = await fetchPayment(body.razorpay_payment_id);
    if (
      payment.order_id !== order.razorpay.orderId ||
      payment.amount !== order.pricing.total * 100 ||
      payment.currency !== 'INR' ||
      payment.status !== 'captured'
    ) {
      throw new HttpError(409, 'Payment is not confirmed yet.', 'not_confirmed');
    }

    const paid = await markOrderPaid({ publicId: order.publicId }, body.razorpay_payment_id, describePayment(payment));
    const final = paid ?? order;
    if (final.status === 'paid') runAfter(() => sendOrderEmailsOnce(final.publicId));
    return json({ order: toPublicOrder(final) });
  } catch (err) {
    return handleError(err);
  }
}
