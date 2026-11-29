import type { Metadata } from 'next';
import styles from '@/components/admin/admin.module.css';
import AdminShell from '@/components/admin/AdminShell';
import { isAdminAuthenticated } from '@/server/services/admin-auth';

export const metadata: Metadata = {
  title: 'Admin — breathEN',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const authed = await isAdminAuthenticated();
  if (authed) return <AdminShell>{children}</AdminShell>;

  // Signed out: no navigation, just the brand above the sign-in form.
  return (
    <div className={styles.shell} data-signed-out>
      <header className={styles.loginBar}>
        <span className={styles.brand}>
          breath<span>EN</span> admin
        </span>
      </header>
      {children}
    </div>
  );
}
