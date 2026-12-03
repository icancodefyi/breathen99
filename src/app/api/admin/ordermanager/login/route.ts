import { cookies } from 'next/headers';
import { clientIp, handleError, HttpError, json, parseBody } from '@/lib/http';
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_TTL_SEC,
  createSessionToken,
  passwordMatches,
  sessionCookieOptions,
} from '@/lib/admin-session';
import { loginSchema } from '@/lib/validation/admin';
import { getOrdersConfig } from '@/server/services/admin-auth';
import { enforceRateLimit } from '@/server/services/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * The order manager's own login. Only ORDERS_PASSWORD works here, and it signs in with the 'orders' role:
 * full control of orders, view only everywhere else. The admin password is not accepted on this route.
 */
export async function POST(req: Request) {
  try {
    const config = getOrdersConfig();
    if (!config) throw new HttpError(503, 'The order manager login is not set up.', 'orders_login_disabled');

    // Same strict limits as the admin login, counted separately.
    await enforceRateLimit(`orders-login:${clientIp(req)}`, 5, 600);
    await enforceRateLimit('orders-login:global', 60, 3600);

    const { password } = await parseBody(req, loginSchema);
    if (!passwordMatches(password, config.password)) {
      throw new HttpError(401, 'Incorrect password.', 'bad_password');
    }

    (await cookies()).set(
      ADMIN_COOKIE,
      createSessionToken(config.secret, ADMIN_SESSION_TTL_SEC, Date.now(), 'orders'),
      sessionCookieOptions(ADMIN_SESSION_TTL_SEC),
    );
    return json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
