import { handleError, HttpError, json, parseBody } from '@/lib/http';
import { creatorSlugParamSchema, creatorUpdateSchema } from '@/lib/validation/admin';
import { requireAdminApi } from '@/server/services/admin-auth';
import { deleteCreator, updateCreator } from '@/server/services/creators';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  try {
    await requireAdminApi(req);
    const { slug } = await ctx.params;
    if (!creatorSlugParamSchema.safeParse(slug).success) throw new HttpError(404, 'Creator not found.');
    const body = await parseBody(req, creatorUpdateSchema);
    await updateCreator(slug, body);
    return json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  try {
    await requireAdminApi(req);
    const { slug } = await ctx.params;
    if (!creatorSlugParamSchema.safeParse(slug).success) throw new HttpError(404, 'Creator not found.');
    await deleteCreator(slug);
    return json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
