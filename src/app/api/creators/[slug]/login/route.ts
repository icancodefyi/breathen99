import { cookies } from 'next/headers';
import { clientIp, handleError, HttpError, json, parseBody } from '@/lib/http';
import {
  createCreatorToken,
  CREATOR_COOKIE,
  CREATOR_SESSION_TTL_SEC,
  creatorCookieOptions,
} from '@/lib/creator-session';
import { getServerEnv } from '@/lib/env';
import { creatorSlugParamSchema, loginSchema } from '@/lib/validation/admin';
import { checkCreatorPassword } from '@/server/services/creator-auth';
import { enforceRateLimit } from '@/server/services/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  try {
    const { ADMIN_SESSION_SECRET: secret } = getServerEnv();
    if (!secret) throw new HttpError(503, 'Creator sign-in is not set up.', 'creator_login_disabled');

    const { slug } = await ctx.params;
    // The same answer for an unknown, switched-off or wrong-password creator, so names cannot be probed.
    const wrong = new HttpError(401, 'Incorrect password.', 'bad_password');
    if (!creatorSlugParamSchema.safeParse(slug).success) throw wrong;

    await enforceRateLimit(`creator-login:${clientIp(req)}`, 5, 600);
    await enforceRateLimit(`creator-login:slug:${slug}`, 30, 3600);

    const { password } = await parseBody(req, loginSchema);
    const version = await checkCreatorPassword(slug, password);
    if (!version) throw wrong;

    (await cookies()).set(
      CREATOR_COOKIE,
      createCreatorToken(secret, { slug, version }),
      creatorCookieOptions(CREATOR_SESSION_TTL_SEC),
    );
    return json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
