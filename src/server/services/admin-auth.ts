import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getServerEnv, publicEnv } from '@/lib/env';
import { ADMIN_COOKIE, readSessionToken, type AdminRole } from '@/lib/admin-session';
import { roleCanCall, type AdminArea } from '@/lib/admin-permissions';
import { HttpError } from '@/lib/http';

/** Returns null when admin credentials are not configured (admin is then disabled). */
export function getAdminConfig() {
  const { ADMIN_PASSWORD, ADMIN_SESSION_SECRET } = getServerEnv();
  if (!ADMIN_PASSWORD || !ADMIN_SESSION_SECRET) return null;
  return { password: ADMIN_PASSWORD, secret: ADMIN_SESSION_SECRET };
}

/** The order-manager login. Null (switched off) unless ORDERS_PASSWORD and the session secret are both set. */
export function getOrdersConfig() {
  const { ORDERS_PASSWORD, ADMIN_SESSION_SECRET } = getServerEnv();
  if (!ORDERS_PASSWORD || !ADMIN_SESSION_SECRET) return null;
  return { password: ORDERS_PASSWORD, secret: ADMIN_SESSION_SECRET };
}

/** The role of the signed-in person, or null when nobody valid is signed in. */
export async function getAdminRole(): Promise<AdminRole | null> {
  const { ADMIN_SESSION_SECRET } = getServerEnv();
  if (!ADMIN_SESSION_SECRET) return null;
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  return readSessionToken(token, ADMIN_SESSION_SECRET)?.role ?? null;
}

/** True when anyone (any role) is signed in. */
export async function isAdminAuthenticated(): Promise<boolean> {
  return (await getAdminRole()) !== null;
}

/** For admin pages: bounce to the login screen. Returns the role, which decides what the page lets them change. */
export async function requireAdminPage(): Promise<AdminRole> {
  const role = await getAdminRole();
  if (!role) redirect('/admin/login');
  return role as AdminRole;
}

/**
 * For admin API routes: 401 unless signed in; mutating requests must also come from our own origin, and the
 * person's role must allow that area. `area` says what the route changes: 'orders' for order management,
 * 'admin' (the default) for everything else. Returns the role.
 */
export async function requireAdminApi(req: Request, area: AdminArea = 'admin'): Promise<AdminRole> {
  const role = await getAdminRole();
  if (!role) throw new HttpError(401, 'Not signed in.');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const origin = req.headers.get('origin');
    const allowed = new URL(publicEnv.NEXT_PUBLIC_SITE_URL).origin;
    const host = req.headers.get('host');
    const sameHost = origin && host && new URL(origin).host === host;
    if (!origin || (origin !== allowed && !sameHost)) throw new HttpError(403, 'Cross-origin request blocked.');
  }
  if (!roleCanCall(role, req.method, area)) {
    throw new HttpError(403, 'Your login can only change orders. Everything else is view only.', 'read_only');
  }
  return role;
}
