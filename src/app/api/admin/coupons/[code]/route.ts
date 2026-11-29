import { handleError, HttpError, json, parseBody } from '@/lib/http';
import { couponActiveSchema, couponCodeParamSchema } from '@/lib/validation/admin';
import { requireAdminApi } from '@/server/services/admin-auth';
import { setCouponActive } from '@/server/services/coupons';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, ctx: { params: Promise<{ code: string }> }) {
  try {
    await requireAdminApi(req);
    const { code } = await ctx.params;
    if (!couponCodeParamSchema.safeParse(code).success) throw new HttpError(404, 'Coupon not found.');
    const body = await parseBody(req, couponActiveSchema);
    await setCouponActive(code, body.active);
    return json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
