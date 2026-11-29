'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { TEXTAREA } from '@/components/ui/controls';
import { SELECT } from '@/components/ui/controls';
import { useToast } from '@/components/ui/Toast';

const OPTIONS = [
  { value: 'new', label: 'New (to ship)' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function FulfilmentForm({ publicId, status, note }: { publicId: string; status: string; note: string }) {
  const router = useRouter();
  const toast = useToast();
  const [value, setValue] = useState(status);
  const [text, setText] = useState(note);
  const [msg, setMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/orders/${publicId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: value, note: text }),
      });
      if (res.ok) {
        setMsg({ type: 'ok', text: 'Saved.' });
        toast('Order updated');
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        setMsg({ type: 'error', text: data.error || 'Could not save.' });
      }
    } catch {
      setMsg({ type: 'error', text: 'Network error.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save}>
      <label
        className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink"
        htmlFor="fulfil-status"
      >
        Fulfilment status
        <select id="fulfil-status" className={SELECT} value={value} onChange={(e) => setValue(e.target.value)}>
          {OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <label
        className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink"
        htmlFor="fulfil-note"
        style={{ marginTop: 12 }}
      >
        Note (courier, tracking number, etc.)
        <textarea
          id="fulfil-note"
          className={TEXTAREA}
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <div style={{ marginTop: 12 }}>
        <button
          type="submit"
          className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-red bg-red text-white hover:bg-red-deep`}
          disabled={busy}
        >
          {busy ? 'Saving…' : 'Save'}
        </button>
      </div>
      <div
        role="status"
        className={msg?.type === 'ok' ? 'mt-2.5 text-small text-success' : 'mt-2.5 text-small text-red-deep'}
      >
        {msg?.text}
      </div>
    </form>
  );
}
