import { handleError, json } from '@/lib/http';
import { requireAdminApi } from '@/server/services/admin-auth';
import { syncPendingPayments } from '@/server/services/payment-sync';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Admin only: confirm unpaid orders that Razorpay shows as captured. */
export async function POST(req: Request) {
  try {
    await requireAdminApi(req, 'orders');
    return json(await syncPendingPayments());
  } catch (err) {
    return handleError(err);
  }
}
