'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './admin.module.css';

/** Asks the server to check Razorpay for any order that was paid but not confirmed. */
export default function SyncPaymentsButton() {
  const router = useRouter();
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
      router.refresh();
    } catch {
      setMsg('Network error.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <span style={{ display: 'inline-flex', gap: 12, alignItems: 'center' }}>
      <button type="button" className={styles.btnGhost} onClick={run} disabled={busy}>
        {busy ? 'Checking Razorpay…' : 'Check unpaid orders with Razorpay'}
      </button>
      {msg && (
        <span role="status" className={styles.muted}>
          {msg}
        </span>
      )}
    </span>
  );
}
