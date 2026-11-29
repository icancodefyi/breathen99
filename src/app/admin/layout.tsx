import type { Metadata } from 'next';
import AdminShell from '@/components/admin/AdminShell';
import { ToastProvider } from '@/components/ui/Toast';
import { isAdminAuthenticated } from '@/server/services/admin-auth';

export const metadata: Metadata = {
  title: 'Admin — breathEN',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const authed = await isAdminAuthenticated();
  if (authed)
    return (
      <ToastProvider>
        <AdminShell>{children}</AdminShell>
      </ToastProvider>
    );

  // Signed out: no navigation, just the brand above the sign-in form.
  return (
    <div className="min-h-screen bg-bg font-sans text-ink">
      <header className="flex items-center border-b border-line px-(--gutter) py-[22px]">
        <span className="text-[1.15rem] font-medium tracking-[-0.04em] text-ink no-underline [&_span]:text-red">
          breath<span>EN</span> admin
        </span>
      </header>
      {children}
    </div>
  );
}
