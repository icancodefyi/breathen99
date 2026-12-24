import { handleError, HttpError, json, parseBody } from '@/lib/http';
import { creatorPasswordSchema, creatorSlugParamSchema } from '@/lib/validation/admin';
import { requireAdminApi } from '@/server/services/admin-auth';
import { setCreatorPassword } from '@/server/services/creator-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Admin only: set a creator's dashboard password, or reset it to the name-based one. */
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  try {
    await requireAdminApi(req);
    const { slug } = await ctx.params;
    if (!creatorSlugParamSchema.safeParse(slug).success) throw new HttpError(404, 'Creator not found.');
    const { password } = await parseBody(req, creatorPasswordSchema);
    await setCreatorPassword(slug, password);
    return json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
