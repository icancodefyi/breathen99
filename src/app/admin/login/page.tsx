import { redirect } from 'next/navigation';
import PageHead from '@/components/admin/PageHead';
import LoginForm from '@/components/admin/LoginForm';
import { getAdminConfig, isAdminAuthenticated } from '@/server/services/admin-auth';

export default async function AdminLoginPage() {
  if (await isAdminAuthenticated()) redirect('/admin');
  const configured = Boolean(getAdminConfig());
  return (
    <main className="mx-auto my-[clamp(48px,12vh,140px)] max-w-[460px] px-(--gutter)">
      <PageHead eyebrow="Admin" title="Sign in" />
      {configured ? (
        <LoginForm />
      ) : (
        <div className="mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]" role="alert">
          Admin access is not configured. Set <code>ADMIN_PASSWORD</code> and <code>ADMIN_SESSION_SECRET</code> in the
          environment.
        </div>
      )}
    </main>
  );
}
