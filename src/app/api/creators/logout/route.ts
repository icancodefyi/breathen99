import { cookies } from 'next/headers';
import { handleError, json } from '@/lib/http';
import { CREATOR_COOKIE, creatorCookieOptions } from '@/lib/creator-session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    (await cookies()).set(CREATOR_COOKIE, '', creatorCookieOptions(0));
    return json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
