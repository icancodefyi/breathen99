import { handleError, HttpError, json, parseBody } from '@/lib/http';
import { couponCodeParamSchema, couponUpdateSchema } from '@/lib/validation/admin';
import { requireAdminApi } from '@/server/services/admin-auth';
import { deleteCoupon, updateCoupon } from '@/server/services/coupons';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, ctx: { params: Promise<{ code: string }> }) {
  try {
    await requireAdminApi(req);
    const { code } = await ctx.params;
    if (!couponCodeParamSchema.safeParse(code).success) throw new HttpError(404, 'Coupon not found.');
    const body = await parseBody(req, couponUpdateSchema);
    await updateCoupon(code, body);
    return json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ code: string }> }) {
  try {
    await requireAdminApi(req);
    const { code } = await ctx.params;
    if (!couponCodeParamSchema.safeParse(code.toUpperCase()).success) throw new HttpError(404, 'Coupon not found.');
    await deleteCoupon(code.toUpperCase());
    return json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
