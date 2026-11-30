'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { send } from './api';
import { useToast } from '@/components/ui/Toast';

/**
 * Deletes one record after the admin confirms. `redirectTo` is where to go afterwards (e.g. the list),
 * otherwise the page just refreshes.
 */
const BTN_GHOST =
  'inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-4 py-2 font-sans text-[0.86rem] font-medium leading-none transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 border-line-strong bg-transparent hover:border-ink hover:bg-white';

export default function DeleteButton({
  url,
  what,
  redirectTo,
}: {
  url: string;
  /** What is being deleted, for the confirmation, e.g. "coupon SUMMER10". */
  what: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!window.confirm(`Delete ${what}? This cannot be undone. Past orders and visits stay in the records.`)) return;
    setBusy(true);
    try {
      await send(url, 'DELETE');
      toast(`Deleted ${what}`);
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : `Could not delete ${what}.`, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" onClick={remove} disabled={busy} className={`${BTN_GHOST} text-red-deep`}>
      {busy ? 'Deleting…' : 'Delete'}
    </button>
  );
}
