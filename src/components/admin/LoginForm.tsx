'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CONTROL } from '@/components/ui/controls';

/** The sign-in form. The admin login and the order manager login use the same form with different targets. */
export default function LoginForm({
  endpoint = '/api/admin/login',
  redirectTo = '/admin',
}: {
  endpoint?: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        router.replace(redirectTo);
        router.refresh();
        return;
      }
      const data = await res.json().catch(() => ({}));
      setError(res.status === 429 ? 'Too many attempts. Please wait a few minutes.' : data.error || 'Sign-in failed.');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]">
      <label
        className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink"
        htmlFor="admin-password"
      >
        Password
        <input
          id="admin-password"
          type="password"
          className={CONTROL}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoFocus
        />
      </label>
      <div style={{ marginTop: 14 }}>
        <button
          type="submit"
          className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-red bg-red text-white hover:bg-red-deep`}
          disabled={busy}
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </div>
      <div role="alert" className="mt-2.5 text-small text-red-deep">
        {error}
      </div>
    </form>
  );
}
