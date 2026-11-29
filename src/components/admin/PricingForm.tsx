'use client';
import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { send } from './api';
import { inr } from './format';
import { CONTROL } from '@/components/ui/controls';
import { useToast } from '@/components/ui/Toast';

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
  const toast = useToast();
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
      toast('Prices saved');
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Network error. Nothing was saved.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={save}
      className="mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]"
      aria-label="Edit prices"
    >
      <h2 className="mb-4 mt-[clamp(36px,5vw,56px)] text-eyebrow font-medium uppercase text-ink-3">Pack prices</h2>
      <div className="grid gap-2.5">
        <div
          className={`grid items-center gap-3.5 pb-0 pl-3 pr-[18px] pt-0 text-eyebrow font-medium uppercase tracking-[0.14em] text-ink-3 grid-cols-[64px_minmax(0,1.1fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1.2fr)] max-[640px]:grid-cols-[64px_1fr] max-[640px]:[&>:nth-child(n+3)]:col-span-full max-[640px]:hidden`}
          aria-hidden
        >
          <span />
          <span>Pack</span>
          <span>MRP (₹)</span>
          <span>Selling price (₹)</span>
          <span className="text-right">Discount</span>
        </div>
        {prices.map((r) => {
          const mrp = Number(r.mrp) || 0;
          const price = Number(r.price) || 0;
          const off = mrp - price;
          return (
            <div
              key={r.qty}
              className="grid items-center gap-3.5 rounded-[20px] bg-white py-3 pl-3 pr-[18px] tabular-nums grid-cols-[64px_minmax(0,1.1fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1.2fr)] max-[640px]:grid-cols-[64px_1fr] max-[640px]:[&>:nth-child(n+3)]:col-span-full [&_input]:w-full [&_input]:border-transparent [&_input]:bg-surface"
            >
              <span className="block h-16 w-16 overflow-hidden rounded-2xl bg-surface [&_img]:h-full [&_img]:w-full [&_img]:object-cover">
                <Image src={r.image} alt="" width={96} height={96} />
              </span>
              <span className="flex flex-col gap-0.5 font-medium tracking-[-0.015em]">
                {r.label}
                <span className="text-caption text-ink-3">
                  {price > 0 ? `${inr(Math.round(price / r.qty))} per can` : ''}
                </span>
              </span>
              <input
                className={CONTROL}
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
                className={CONTROL}
                aria-label={`${r.label} selling price`}
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                value={r.price}
                onChange={(e) => setField(r.qty, 'price', e.target.value)}
                required
              />
              <span
                className={`text-right ${off > 0 ? 'text-small font-medium text-success' : 'text-small font-medium text-red-deep'}`}
              >
                {off > 0 ? `${inr(off)} · ${Math.round((off / mrp) * 100)}% off` : 'No discount'}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-ink bg-ink text-white hover:bg-ink-hover"
          disabled={busy}
        >
          {busy ? 'Saving…' : 'Save prices'}
        </button>
        {msg && (
          <span
            role="status"
            className={msg.ok ? 'mt-2.5 text-small text-success' : 'mt-2.5 text-small text-red-deep'}
            style={{ margin: 0 }}
          >
            {msg.text}
          </span>
        )}
      </div>
    </form>
  );
}
