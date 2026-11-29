'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/Toast';

/** Asks the server to check Razorpay for any order that was paid but not confirmed. */
export default function SyncPaymentsButton() {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function run() {
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch('/api/admin/sync-payments', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg(data.error || 'Could not check payments.');
        return;
      }
      setMsg(`Checked ${data.checked} unpaid order(s); confirmed ${data.confirmed}.`);
      toast(`Checked ${data.checked} unpaid orders. ${data.confirmed} newly confirmed.`);
      router.refresh();
    } catch {
      setMsg('Network error.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <span style={{ display: 'inline-flex', gap: 12, alignItems: 'center' }}>
      <button
        type="button"
        className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-line-strong bg-transparent text-ink hover:border-ink hover:bg-white"
        onClick={run}
        disabled={busy}
      >
        {busy ? 'Checking Razorpay…' : 'Check unpaid orders with Razorpay'}
      </button>
      {msg && (
        <span role="status" className="text-caption text-ink-3">
          {msg}
        </span>
      )}
    </span>
  );
}
