import { handleError, HttpError, json, parseBody } from '@/lib/http';
import { fulfilmentSchema, orderPublicIdSchema } from '@/lib/validation/admin';
import type { FulfilmentStatus } from '@/server/models/types';
import { requireAdminApi } from '@/server/services/admin-auth';
import { getAdminOrder, updateFulfilment } from '@/server/services/admin-orders';
import { sendFulfilmentEmailOnce } from '@/server/services/notifications';
import { runAfter } from '@/lib/after';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, ctx: { params: Promise<{ publicId: string }> }) {
  try {
    await requireAdminApi(req, 'orders');
    const { publicId } = await ctx.params;
    if (!orderPublicIdSchema.safeParse(publicId).success) throw new HttpError(404, 'Order not found.');

    const body = await parseBody(req, fulfilmentSchema);
    const before = await getAdminOrder(publicId);
    const updated = await updateFulfilment(publicId, body.status as FulfilmentStatus, body.note);
    if (!updated) throw new HttpError(404, 'Order not found.');

    // Email the customer when a shipment, delivery or cancellation is recorded (not for re-saves).
    const next = body.status;
    const changed = before?.fulfilment?.status !== next;
    if (changed && (next === 'shipped' || next === 'delivered' || next === 'cancelled')) {
      runAfter(() => sendFulfilmentEmailOnce(publicId, next, body.note));
    }
    return json({ fulfilment: updated.fulfilment });
  } catch (err) {
    return handleError(err);
  }
}
