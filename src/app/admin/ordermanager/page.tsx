import { redirect } from 'next/navigation';
import PageHead from '@/components/admin/PageHead';
import LoginForm from '@/components/admin/LoginForm';
import { getAdminRole, getOrdersConfig } from '@/server/services/admin-auth';

export const dynamic = 'force-dynamic';

/** The order manager's own sign-in page. Signing in here gives order management and view-only everywhere else. */
export default async function OrderManagerLoginPage() {
  const role = await getAdminRole();
  if (role === 'orders') redirect('/admin/orders');
  if (role === 'admin') redirect('/admin');
  const configured = Boolean(getOrdersConfig());
  return (
    <main className="mx-auto my-[clamp(48px,12vh,140px)] max-w-[460px] px-(--gutter)">
      <PageHead eyebrow="Order manager" title="Sign in" />
      {configured ? (
        <LoginForm endpoint="/api/admin/ordermanager/login" redirectTo="/admin/orders" />
      ) : (
        <div className="mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]" role="alert">
          The order manager login is not set up. Set <code>ORDERS_PASSWORD</code> in the environment.
        </div>
      )}
    </main>
  );
}
