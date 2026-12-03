import type { AdminRole } from '@/lib/admin-session';

/**
 * Which part of the admin a request changes. Every admin write route names its area; the
 * orders-only login may change the 'orders' area and nothing else.
 */
export type AdminArea = 'orders' | 'admin';

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Whether this role may make this kind of request. Reading is allowed for every signed-in role. */
export function roleCanCall(role: AdminRole, method: string, area: AdminArea): boolean {
  if (READ_METHODS.has(method.toUpperCase())) return true;
  if (role === 'admin') return true;
  return area === 'orders';
}
