import { handleError, json, parseBody } from '@/lib/http';
import { couponCreateSchema } from '@/lib/validation/admin';
import { requireAdminApi } from '@/server/services/admin-auth';
import { createCoupon } from '@/server/services/coupons';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    await requireAdminApi(req);
    const body = await parseBody(req, couponCreateSchema);
    await createCoupon({ ...body, discountPct: body.discountPct ?? 0 });
    return json({ ok: true }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
