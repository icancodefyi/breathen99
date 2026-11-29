'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './admin.module.css';

interface Row {
  qty: number;
  label: string;
  price: string;
}

export default function PricingForm({ mrp, rows }: { mrp: number; rows: Row[] }) {
  const router = useRouter();
  const [mrpValue, setMrpValue] = useState(String(mrp));
  const [prices, setPrices] = useState(rows);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const setPrice = (qty: number, value: string) =>
    setPrices((rs) => rs.map((r) => (r.qty === qty ? { ...r, price: value } : r)));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/admin/pricing', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mrpPrice: Number(mrpValue),
          packs: prices.map((r) => ({ qty: r.qty, price: Number(r.price) })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg({ ok: false, text: data.error || 'Could not save the prices.' });
        return;
      }
      setMsg({ ok: true, text: 'Prices saved. The checkout uses them from now on.' });
      router.refresh();
    } catch {
      setMsg({ ok: false, text: 'Network error. Nothing was saved.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className={styles.card} aria-label="Edit prices">
      <div className={styles.grid}>
        <label className={styles.field}>
          MRP per can (₹)
          <input
            className={styles.input}
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            value={mrpValue}
            onChange={(e) => setMrpValue(e.target.value)}
            required
          />
        </label>
      </div>
      <h2 className={styles.cardTitle} style={{ marginTop: 20 }}>
        Pack prices (₹)
      </h2>
      <div className={styles.grid}>
        {prices.map((r) => (
          <label key={r.qty} className={styles.field}>
            {r.label}
            <input
              className={styles.input}
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              value={r.price}
              onChange={(e) => setPrice(r.qty, e.target.value)}
              required
            />
          </label>
        ))}
      </div>
      <p className={styles.muted} style={{ marginTop: 12 }}>
        Pack sizes are fixed at 1, 2, 3 and 6 cans. Each order is priced from these values at the moment it is placed,
        so an order already placed keeps its price.
      </p>
      <div style={{ marginTop: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
        <button type="submit" className={styles.btn} disabled={busy}>
          {busy ? 'Saving…' : 'Save prices'}
        </button>
        {msg && (
          <span role="status" className={msg.ok ? styles.ok : styles.error}>
            {msg.text}
          </span>
        )}
      </div>
    </form>
  );
}
