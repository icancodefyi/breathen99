'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import LogoutButton from './LogoutButton';
import type { AdminRole } from '@/lib/admin-session';

const NAV = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/orders', label: 'Orders' },
  { href: '/admin/creators', label: 'Creators' },
  { href: '/admin/coupons', label: 'Coupons' },
  { href: '/admin/links', label: 'Tracking links' },
  { href: '/admin/notifications', label: 'Notifications' },
  { href: '/admin/pricing', label: 'Prices' },
];

const LINK =
  'flex items-center rounded-(--radius-pill) px-4 py-3 text-[0.95rem] font-medium tracking-[-0.005em] text-ink-2 no-underline transition-[background-color,color] duration-300 ease-[var(--ease-out)] hover:bg-surface hover:text-ink aria-[current=page]:bg-ink aria-[current=page]:text-white';

/** The signed-in admin frame: a sidebar on desktop, a slide-over menu on phones. */
export default function AdminShell({ children, role = 'admin' }: { children: React.ReactNode; role?: AdminRole }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));
  // The order manager can change orders only. Every other page is shown, but nothing on it can be used.
  const readOnly = role === 'orders' && !pathname.startsWith('/admin/orders');

  return (
    <div className="min-h-screen bg-bg font-sans text-ink max-[900px]:block min-[901px]:grid min-[901px]:grid-cols-[248px_minmax(0,1fr)]">
      <aside
        id="admin-sidebar"
        data-open={open}
        className="sticky top-0 z-30 flex h-screen flex-col gap-10 border-r border-line bg-bg px-5 pb-6 pt-8 max-[900px]:fixed max-[900px]:inset-y-0 max-[900px]:left-0 max-[900px]:w-[min(300px,86vw)] max-[900px]:-translate-x-full max-[900px]:transition-transform max-[900px]:duration-[400ms] max-[900px]:ease-[var(--ease-out)] data-[open=true]:max-[900px]:translate-x-0 data-[open=true]:max-[900px]:shadow-[0_0_60px_rgba(11,11,12,0.18)]"
      >
        <Link
          href="/admin"
          className="flex flex-col gap-1.5 px-3.5 text-ink no-underline"
          onClick={() => setOpen(false)}
        >
          <span className="text-[1.5rem] font-medium leading-none tracking-[-0.045em]">
            breath<b className="font-medium text-red">EN</b>
          </span>
          <small className="text-[0.72rem] font-medium uppercase tracking-[0.16em] text-ink-3">
            {role === 'orders' ? 'Order manager' : 'Admin'}
          </small>
        </Link>

        <nav className="flex flex-col gap-1" aria-label="Admin sections">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={LINK}
              aria-current={isActive(n.href) ? 'page' : undefined}
              onClick={() => setOpen(false)}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-0.5 border-t border-line pt-4">
          <Link href="/" target="_blank" rel="noopener" className={LINK}>
            View store ↗
          </Link>
          <LogoutButton
            loginPath={role === 'orders' ? '/admin/ordermanager' : '/admin/login'}
            className="flex w-full cursor-pointer items-center rounded-(--radius-pill) border-0 bg-transparent px-4 py-3 text-left font-sans text-[0.95rem] font-medium text-ink-3 transition-[background-color,color] duration-300 ease-[var(--ease-out)] hover:bg-surface hover:text-ink"
          />
        </div>
      </aside>

      {open && (
        <button
          type="button"
          className="fixed inset-0 z-20 cursor-default border-0 bg-[rgba(11,11,12,0.4)] min-[901px]:hidden"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="min-w-0">
        <header className="sticky top-0 z-10 hidden items-center gap-3.5 border-b border-line bg-white/92 px-5 py-3 backdrop-blur-[12px] max-[900px]:flex">
          <button
            type="button"
            className="grid h-[42px] w-[42px] cursor-pointer place-items-center rounded-(--radius-pill) border border-line-strong bg-white text-ink"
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
          <span className="text-[1.15rem] font-medium tracking-[-0.04em] text-ink">
            breath<span className="text-red">EN</span> admin
          </span>
        </header>
        {readOnly && (
          <div
            role="note"
            className="border-b border-line bg-surface px-[clamp(20px,4vw,48px)] py-3 text-small text-ink-2"
          >
            <strong className="font-medium text-ink">View only.</strong> Your login can manage orders. Everything on
            this page is read-only.
          </div>
        )}
        {/* A disabled fieldset switches off every button, field and dropdown inside it at once. */}
        <fieldset
          disabled={readOnly}
          className="m-0 min-w-0 border-0 p-0 disabled:[&_button]:pointer-events-none disabled:[&_button]:cursor-not-allowed disabled:[&_button]:opacity-45 disabled:[&_input]:cursor-not-allowed disabled:[&_input]:opacity-60 disabled:[&_select]:cursor-not-allowed disabled:[&_select]:opacity-60 disabled:[&_textarea]:cursor-not-allowed disabled:[&_textarea]:opacity-60"
        >
          {children}
        </fieldset>
      </div>
    </div>
  );
}
