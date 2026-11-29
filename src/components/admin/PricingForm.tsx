'use client';
import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import styles from './admin.module.css';
import { send } from './api';
import { inr } from './format';

interface Row {
  qty: number;
  label: string;
  image: string;
  mrp: string;
  price: string;
}

/** Edits each pack's MRP and selling price. This is the one place prices are changed. */
export default function PricingForm({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [prices, setPrices] = useState(rows);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const setField = (qty: number, field: 'mrp' | 'price', value: string) =>
    setPrices((rs) => rs.map((r) => (r.qty === qty ? { ...r, [field]: value } : r)));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await send('/api/admin/pricing', 'PUT', {
        packs: prices.map((r) => ({ qty: r.qty, mrp: Number(r.mrp), price: Number(r.price) })),
      });
      setMsg({ ok: true, text: 'Saved. The landing page and checkout now show these prices.' });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Network error. Nothing was saved.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className={styles.card} aria-label="Edit prices">
      <h2 className={styles.sectionLabel}>Pack prices</h2>
      <div className={styles.priceRows}>
        <div className={`${styles.priceRow} ${styles.priceHead}`} aria-hidden>
          <span />
          <span>Pack</span>
          <span>MRP (₹)</span>
          <span>Selling price (₹)</span>
          <span className={styles.num}>Discount</span>
        </div>
        {prices.map((r) => {
          const mrp = Number(r.mrp) || 0;
          const price = Number(r.price) || 0;
          const off = mrp - price;
          return (
            <div key={r.qty} className={styles.priceRow}>
              <span className={styles.priceThumb}>
                <Image src={r.image} alt="" width={96} height={96} />
              </span>
              <span className={styles.priceName}>
                {r.label}
                <span className={styles.muted}>{price > 0 ? `${inr(Math.round(price / r.qty))} per can` : ''}</span>
              </span>
              <input
                className={styles.input}
                aria-label={`${r.label} MRP`}
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                value={r.mrp}
                onChange={(e) => setField(r.qty, 'mrp', e.target.value)}
                required
              />
              <input
                className={styles.input}
                aria-label={`${r.label} selling price`}
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                value={r.price}
                onChange={(e) => setField(r.qty, 'price', e.target.value)}
                required
              />
              <span className={`${styles.num} ${off > 0 ? styles.saveText : styles.warnText}`}>
                {off > 0 ? `${inr(off)} · ${Math.round((off / mrp) * 100)}% off` : 'No discount'}
              </span>
            </div>
          );
        })}
      </div>

      <div className={styles.formFoot}>
        <button type="submit" className={styles.btn} disabled={busy}>
          {busy ? 'Saving…' : 'Save prices'}
        </button>
        {msg && (
          <span role="status" className={msg.ok ? styles.ok : styles.error} style={{ margin: 0 }}>
            {msg.text}
          </span>
        )}
      </div>
    </form>
  );
}
