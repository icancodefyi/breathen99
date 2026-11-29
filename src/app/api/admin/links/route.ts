import { handleError, json, parseBody } from '@/lib/http';
import { trackingLinkCreateSchema } from '@/lib/validation/admin';
import { requireAdminApi } from '@/server/services/admin-auth';
import { createTrackingLink } from '@/server/services/tracking';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    await requireAdminApi(req);
    const body = await parseBody(req, trackingLinkCreateSchema);
    const slug = await createTrackingLink(body);
    return json({ ok: true, slug }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
