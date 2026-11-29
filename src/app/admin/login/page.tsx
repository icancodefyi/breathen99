import { redirect } from 'next/navigation';
import styles from '@/components/admin/admin.module.css';
import PageHead from '@/components/admin/PageHead';
import LoginForm from '@/components/admin/LoginForm';
import { getAdminConfig, isAdminAuthenticated } from '@/server/services/admin-auth';

export default async function AdminLoginPage() {
  if (await isAdminAuthenticated()) redirect('/admin');
  const configured = Boolean(getAdminConfig());
  return (
    <main className={styles.loginWrap}>
      <PageHead eyebrow="Admin" title="Sign in" />
      {configured ? (
        <LoginForm />
      ) : (
        <div className={styles.card} role="alert">
          Admin access is not configured. Set <code>ADMIN_PASSWORD</code> and <code>ADMIN_SESSION_SECRET</code> in the
          environment.
        </div>
      )}
    </main>
  );
}
