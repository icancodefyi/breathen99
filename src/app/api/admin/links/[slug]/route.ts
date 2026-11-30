import { handleError, HttpError, json, parseBody } from '@/lib/http';
import { trackingLinkUpdateSchema, trackingSlugParamSchema } from '@/lib/validation/admin';
import { requireAdminApi } from '@/server/services/admin-auth';
import { deleteTrackingLink, updateTrackingLink } from '@/server/services/tracking';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  try {
    await requireAdminApi(req);
    const { slug } = await ctx.params;
    if (!trackingSlugParamSchema.safeParse(slug).success) throw new HttpError(404, 'Link not found.');
    const body = await parseBody(req, trackingLinkUpdateSchema);
    await updateTrackingLink(slug, body);
    return json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  try {
    await requireAdminApi(req);
    const { slug } = await ctx.params;
    if (!trackingSlugParamSchema.safeParse(slug).success) throw new HttpError(404, 'Link not found.');
    await deleteTrackingLink(slug);
    return json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
