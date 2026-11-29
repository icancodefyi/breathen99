import { clientIp, handleError, HttpError } from '@/lib/http';
import { orderPublicIdSchema } from '@/lib/validation/admin';
import { enforceRateLimit } from '@/server/services/rate-limit';
import { getOrderByPublicId } from '@/server/services/orders';
import { renderInvoice } from '@/server/services/invoices';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * The invoice PDF for a paid order. Like the thank-you page, it is reached by the order's long random
 * id, which only the buyer (and the confirmation email) has. Unpaid orders have no invoice.
 */
export async function GET(req: Request, ctx: { params: Promise<{ publicId: string }> }) {
  try {
    await enforceRateLimit(`invoice:${clientIp(req)}`, 30, 600);
    const { publicId } = await ctx.params;
    if (!orderPublicIdSchema.safeParse(publicId).success) throw new HttpError(404, 'Invoice not found.');

    const order = await getOrderByPublicId(publicId);
    if (!order || order.status !== 'paid') throw new HttpError(404, 'Invoice not found.');

    const invoice = await renderInvoice(order);
    return new Response(new Uint8Array(invoice.content), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${invoice.filename}"`,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    return handleError(err);
  }
}
