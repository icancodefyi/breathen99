'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { send, todayIst } from './api';
import { CONTROL } from '@/components/ui/controls';
import { useToast } from '@/components/ui/Toast';
import { COUPON_PACK_CHOICES, couponPackLabel } from '@/lib/coupon-pack';

export interface CouponFields {
  code: string;
  name: string;
  discountPct: number;
  /** Pack the coupon works on, or null for every pack. */
  packQty?: number | null;
  /** "percent" (default) or "flat" (a fixed rupee amount). Fixed when the coupon is created. */
  discountType?: 'percent' | 'flat';
  /** The rupee amount off, for a flat coupon. */
  discountRupees?: number | null;
  usageLimit: number | null;
  /** YYYY-MM-DD in India, or null for never. */
  expiresOn: string | null;
  active: boolean;
}

/** Choose a percentage coupon or a flat rupee coupon. */
export function CouponKindSelect({
  value,
  onChange,
}: {
  value: 'percent' | 'flat';
  onChange: (v: 'percent' | 'flat') => void;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
      Discount type
      <select className={CONTROL} value={value} onChange={(e) => onChange(e.target.value as 'percent' | 'flat')}>
        <option value="percent">Percentage (%)</option>
        <option value="flat">Flat amount (₹ off)</option>
      </select>
    </label>
  );
}

/** Dropdown for which pack a general coupon works on. The value is '' for every pack, or the pack size. */
export function CouponPackSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
      Works on
      <select className={CONTROL} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">All packs</option>
        {COUPON_PACK_CHOICES.map((q) => (
          <option key={q} value={String(q)}>
            {couponPackLabel(q)}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Turns the dropdown value into what the server expects: a pack size, or null for every pack. */
function packFromSelect(value: string): number | null {
  return value ? Number(value) : null;
}

/** Shared inputs for discount, usage limit and expiry. */
export function CouponFieldInputs(props: {
  pct: string;
  setPct: (v: string) => void;
  /** Label for the discount amount: "Discount %" or "Amount off (₹)". */
  valueLabel?: string;
  valueMax?: number;
  limit: string;
  setLimit: (v: string) => void;
  expires: string;
  setExpires: (v: string) => void;
}) {
  return (
    <>
      <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
        {props.valueLabel ?? 'Discount %'}
        <input
          className={CONTROL}
          type="number"
          min={1}
          max={props.valueMax ?? 90}
          value={props.pct}
          onChange={(e) => props.setPct(e.target.value)}
          required
        />
      </label>
      <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
        Max uses (blank = no limit)
        <input
          className={CONTROL}
          type="number"
          min={1}
          value={props.limit}
          onChange={(e) => props.setLimit(e.target.value)}
        />
      </label>
      <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
        Expires on (blank = never)
        <input
          className={CONTROL}
          type="date"
          min={todayIst()}
          value={props.expires}
          onChange={(e) => props.setExpires(e.target.value)}
        />
      </label>
    </>
  );
}

/** Create a general coupon. The server does all the checking; this just sends the form. */
export function CouponForm() {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [kind, setKind] = useState<'percent' | 'flat'>('percent');
  const [pct, setPct] = useState('10');
  const [pack, setPack] = useState('');
  const [limit, setLimit] = useState('');
  const [expires, setExpires] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await send('/api/admin/coupons', 'POST', {
        code,
        name: name.trim() || undefined,
        discountType: kind,
        discountPct: kind === 'percent' ? Number(pct) : undefined,
        discountRupees: kind === 'flat' ? Number(pct) : undefined,
        packQty: packFromSelect(pack),
        usageLimit: limit ? Number(limit) : null,
        expiresOn: expires || null,
      });
      setMsg({ ok: true, text: `Coupon ${code.trim().toUpperCase()} created.` });
      toast(`Coupon ${code.trim().toUpperCase()} created`);
      setName('');
      setCode('');
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not create the coupon.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mb-5 flex flex-wrap items-end gap-3.5" aria-label="Create a coupon">
      <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
        Name
        <input
          className={CONTROL}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Diwali sale"
          maxLength={80}
        />
      </label>
      <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
        Code
        <input
          className={CONTROL}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="DIWALI10"
          maxLength={30}
          required
        />
      </label>
      <CouponKindSelect value={kind} onChange={setKind} />
      <CouponPackSelect value={pack} onChange={setPack} />
      <CouponFieldInputs
        pct={pct}
        setPct={setPct}
        valueLabel={kind === 'flat' ? 'Amount off (₹)' : 'Discount %'}
        valueMax={kind === 'flat' ? 100000 : 90}
        limit={limit}
        setLimit={setLimit}
        expires={expires}
        setExpires={setExpires}
      />
      <button
        type="submit"
        className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-ink bg-ink text-white hover:bg-ink-hover"
        disabled={busy}
      >
        {busy ? 'Creating…' : 'Create coupon'}
      </button>
      {msg && (
        <p
          role="status"
          className={msg.ok ? 'mt-2.5 text-small text-success' : 'mt-2.5 text-small text-red-deep'}
          style={{ width: '100%' }}
        >
          {msg.text}
        </p>
      )}
    </form>
  );
}

/** Edit every editable field of a coupon. The code is fixed once created. */
export function CouponEditForm({ coupon }: { coupon: CouponFields }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(coupon.name);
  const isFlat = coupon.discountType === 'flat';
  const [pct, setPct] = useState(String(isFlat ? (coupon.discountRupees ?? 0) : coupon.discountPct));
  const [pack, setPack] = useState(coupon.packQty == null ? '' : String(coupon.packQty));
  const [limit, setLimit] = useState(coupon.usageLimit == null ? '' : String(coupon.usageLimit));
  const [expires, setExpires] = useState(coupon.expiresOn ?? '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await send(`/api/admin/coupons/${encodeURIComponent(coupon.code)}`, 'PATCH', {
        name: name.trim() || coupon.code,
        ...(isFlat ? { discountRupees: Number(pct) } : { discountPct: Number(pct) }),
        packQty: packFromSelect(pack),
        usageLimit: limit ? Number(limit) : null,
        expiresOn: expires || null,
      });
      setMsg({ ok: true, text: 'Saved.' });
      toast('Coupon saved');
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not save.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mb-5 flex flex-wrap items-end gap-3.5" aria-label="Edit coupon">
      <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
        Name
        <input className={CONTROL} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
      </label>
      <CouponPackSelect value={pack} onChange={setPack} />
      <CouponFieldInputs
        pct={pct}
        setPct={setPct}
        valueLabel={isFlat ? 'Amount off (₹)' : 'Discount %'}
        valueMax={isFlat ? 100000 : 90}
        limit={limit}
        setLimit={setLimit}
        expires={expires}
        setExpires={setExpires}
      />
      <p className="mb-0 w-full text-caption text-ink-3">
        Discount type: {isFlat ? 'flat amount off' : 'percentage'}. It can&apos;t be changed after the coupon is
        created.
      </p>
      <button
        type="submit"
        className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-ink bg-ink text-white hover:bg-ink-hover"
        disabled={busy}
      >
        {busy ? 'Saving…' : 'Save changes'}
      </button>
      {msg && (
        <p
          role="status"
          className={msg.ok ? 'mt-2.5 text-small text-success' : 'mt-2.5 text-small text-red-deep'}
          style={{ width: '100%' }}
        >
          {msg.text}
        </p>
      )}
    </form>
  );
}

/** Turn a coupon on or off without deleting it (so its usage history stays). */
export function CouponToggle({ code, active }: { code: string; active: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function toggle() {
    setBusy(true);
    setErr('');
    try {
      await send(`/api/admin/coupons/${encodeURIComponent(code)}`, 'PATCH', { active: !active });
      toast(active ? 'Coupon turned off' : 'Coupon turned on');
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not update.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-line-strong bg-transparent text-ink hover:border-ink hover:bg-white"
        onClick={toggle}
        disabled={busy}
      >
        {active ? 'Turn off' : 'Turn on'}
      </button>
      {err && <span className="mt-2.5 text-small text-red-deep">{err}</span>}
    </>
  );
}
