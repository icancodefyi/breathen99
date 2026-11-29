'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './admin.module.css';
import LogoutButton from './LogoutButton';

const NAV = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/orders', label: 'Orders' },
  { href: '/admin/creators', label: 'Creators' },
  { href: '/admin/coupons', label: 'Coupons' },
  { href: '/admin/pricing', label: 'Prices' },
];

/** The signed-in admin frame: a sidebar on desktop, a slide-over menu on phones. */
export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));

  return (
    <div className={styles.shell}>
      <aside id="admin-sidebar" className={styles.sidebar} data-open={open}>
        <Link href="/admin" className={styles.sideBrand} onClick={() => setOpen(false)}>
          <span className={styles.sideLogo}>
            breath<b>EN</b>
          </span>
          <small>Admin</small>
        </Link>

        <nav className={styles.sideNav} aria-label="Admin sections">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={styles.sideLink}
              aria-current={isActive(n.href) ? 'page' : undefined}
              onClick={() => setOpen(false)}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className={styles.sideFoot}>
          <Link href="/" target="_blank" rel="noopener" className={styles.sideLink}>
            View store ↗
          </Link>
          <LogoutButton className={styles.sideSignOut} />
        </div>
      </aside>

      {open && <button type="button" className={styles.scrim} aria-label="Close menu" onClick={() => setOpen(false)} />}

      <div className={styles.content}>
        <header className={styles.mobileBar}>
          <button
            type="button"
            className={styles.menuBtn}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="admin-sidebar"
            onClick={() => setOpen(true)}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden
            >
              <path d="M4 8h16M4 16h16" />
            </svg>
          </button>
          <span className={styles.brand}>
            breath<span>EN</span> admin
          </span>
        </header>
        {children}
      </div>
    </div>
  );
}
