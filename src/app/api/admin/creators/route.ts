import { handleError, json, parseBody } from '@/lib/http';
import { creatorCreateSchema } from '@/lib/validation/admin';
import { requireAdminApi } from '@/server/services/admin-auth';
import { createCreator } from '@/server/services/creators';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    await requireAdminApi(req);
    const body = await parseBody(req, creatorCreateSchema);
    await createCreator({
      ...body,
      // Default coupon code: the link name in capitals, e.g. "riya" -> "RIYA".
      couponCode: body.couponCode ?? body.slug.replace(/-/g, '').toUpperCase().slice(0, 30),
    });
    return json({ ok: true }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
