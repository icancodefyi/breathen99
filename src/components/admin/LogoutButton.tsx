'use client';
import { useRouter } from 'next/navigation';

export default function LogoutButton({
  className,
  loginPath = '/admin/login',
}: {
  className?: string;
  loginPath?: string;
}) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={
        className ??
        `inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-line-strong bg-transparent text-ink hover:border-ink hover:bg-white`
      }
      onClick={async () => {
        await fetch('/api/admin/logout', { method: 'POST' });
        router.replace(loginPath);
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
