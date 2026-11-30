'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { send, todayIst } from './api';
import { CONTROL } from '@/components/ui/controls';
import { useToast } from '@/components/ui/Toast';
import { COUPON_PACK_CHOICES, couponPackLabel } from '@/lib/coupon-pack';
import { PACK_QTYS } from '@/config/pricing';

type Kind = 'percent' | 'flat' | 'fixed';

export interface CouponFields {
  code: string;
  name: string;
  discountPct: number;
  /** Pack the coupon works on, or null for every pack. */
  packQty?: number | null;
  /** "percent" (default), "flat" (a rupee amount off the MRP) or "fixed" (a set price for each pack). Fixed when created. */
  discountType?: Kind;
  /** The rupee amount off, for a flat coupon. */
  discountRupees?: number | null;
  /** The price of each pack, for a fixed-price coupon. */
  fixedPrices?: { qty: number; price: number }[];
  /** The offer for each pack in a per-can coupon: a percentage off the MRP, or a rupee amount off it. */
  packOffers?: { qty: number; type: 'percent' | 'flat'; value: number }[];
  usageLimit: number | null;
  /** YYYY-MM-DD in India, or null for never. */
  expiresOn: string | null;
  active: boolean;
}

const KIND_LABEL: Record<Kind, string> = {
  percent: 'Per can: % or ₹ off the MRP, set for each can',
  flat: 'Flat amount off the MRP (₹)',
  fixed: 'Fixed price for each pack (₹)',
};

const PACK_NAME: Record<number, string> = { 1: '1 can', 2: 'Pack of 2', 6: 'Pack of 6' };

/** The standard doctor prices, filled in for a new fixed-price coupon. They can be edited before saving. */
const DOCTOR_FIXED_DEFAULTS: Record<number, string> = { 1: '625', 2: '1200', 6: '3100' };

/** Choose the kind of coupon: a percentage for each can, a flat rupee amount, or a fixed price for each pack. */
export function CouponKindSelect({ value, onChange }: { value: Kind; onChange: (v: Kind) => void }) {
  return (
    <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
      Discount type
      <select className={CONTROL} value={value} onChange={(e) => onChange(e.target.value as Kind)}>
        {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
          <option key={k} value={k}>
            {KIND_LABEL[k]}
          </option>
        ))}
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

export type OfferDraft = { type: 'percent' | 'flat'; value: string };

/** For each can size: pick % or ₹ off, then the amount. */
export function PackOfferInputs({
  values,
  onChange,
}: {
  values: Record<number, OfferDraft>;
  onChange: (qty: number, v: OfferDraft) => void;
}) {
  return (
    <>
      {PACK_QTYS.map((q) => {
        const v = values[q] ?? { type: 'percent' as const, value: '' };
        return (
          <div key={q} className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
            <span>{PACK_NAME[q]} off</span>
            <div className="flex gap-2">
              <select
                className={CONTROL}
                aria-label={`${PACK_NAME[q]} off type`}
                value={v.type}
                onChange={(e) => onChange(q, { ...v, type: e.target.value as 'percent' | 'flat' })}
              >
                <option value="percent">%</option>
                <option value="flat">₹ off</option>
              </select>
              <input
                className={CONTROL}
                aria-label={`${PACK_NAME[q]} off amount`}
                type="number"
                min={1}
                max={v.type === 'percent' ? 90 : 100000}
                step={1}
                value={v.value}
                onChange={(e) => onChange(q, { ...v, value: e.target.value })}
                required
              />
            </div>
          </div>
        );
      })}
    </>
  );
}

/** The three set prices of a fixed-price coupon: one for 1 can, one for 2 cans, one for 6 cans. */
export function FixedPriceInputs({
  values,
  onChange,
}: {
  values: Record<number, string>;
  onChange: (qty: number, v: string) => void;
}) {
  return (
    <>
      {PACK_QTYS.map((q) => (
        <label key={q} className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
          {PACK_NAME[q]} price (₹)
          <input
            className={CONTROL}
            type="number"
            min={1}
            step={1}
            value={values[q] ?? ''}
            onChange={(e) => onChange(q, e.target.value)}
            required
          />
        </label>
      ))}
    </>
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
      <LimitAndExpiry
        limit={props.limit}
        setLimit={props.setLimit}
        expires={props.expires}
        setExpires={props.setExpires}
      />
    </>
  );
}

/** Max uses and expiry, shared by every kind of coupon. */
export function LimitAndExpiry(props: {
  limit: string;
  setLimit: (v: string) => void;
  expires: string;
  setExpires: (v: string) => void;
}) {
  return (
    <>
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

const BUTTON =
  'inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-ink bg-ink text-white hover:bg-ink-hover';

/** Create a coupon. The server does all the checking; this just sends the form. */
export function CouponForm() {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [kind, setKind] = useState<Kind>('percent');
  const [pct, setPct] = useState('10');
  const [offers, setOffers] = useState<Record<number, OfferDraft>>({});
  const [fixed, setFixed] = useState<Record<number, string>>({});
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
        discountRupees: kind === 'flat' ? Number(pct) : undefined,
        packOffers:
          kind === 'percent'
            ? PACK_QTYS.map((q) => ({
                qty: q,
                type: offers[q]?.type ?? 'percent',
                value: Number(offers[q]?.value),
              }))
            : undefined,
        fixedPrices: kind === 'fixed' ? PACK_QTYS.map((q) => ({ qty: q, price: Number(fixed[q]) })) : undefined,
        packQty: kind === 'percent' || kind === 'fixed' ? null : packFromSelect(pack),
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
        Name (clinic or doctor)
        <input
          className={CONTROL}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Om Physio"
          maxLength={80}
        />
      </label>
      <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
        Code
        <input
          className={CONTROL}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="OMPHYSIO"
          maxLength={30}
          required
        />
      </label>
      <CouponKindSelect
        value={kind}
        onChange={(k) => {
          setKind(k);
          // Start a fixed-price coupon from the standard doctor prices. They are only defaults: the admin can change them.
          if (k === 'fixed') setFixed((f) => ({ ...DOCTOR_FIXED_DEFAULTS, ...f }));
        }}
      />
      {kind === 'percent' && (
        <PackOfferInputs values={offers} onChange={(q, v) => setOffers((f) => ({ ...f, [q]: v }))} />
      )}
      {kind === 'fixed' && <FixedPriceInputs values={fixed} onChange={(q, v) => setFixed((f) => ({ ...f, [q]: v }))} />}
      {kind === 'flat' && (
        <>
          <CouponPackSelect value={pack} onChange={setPack} />
          <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
            Amount off (₹)
            <input
              className={CONTROL}
              type="number"
              min={1}
              max={100000}
              value={pct}
              onChange={(e) => setPct(e.target.value)}
              required
            />
          </label>
        </>
      )}
      <LimitAndExpiry limit={limit} setLimit={setLimit} expires={expires} setExpires={setExpires} />
      <button type="submit" className={BUTTON} disabled={busy}>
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

/** Edit every editable field of a coupon. The code and the kind of discount are fixed once created. */
export function CouponEditForm({ coupon }: { coupon: CouponFields }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(coupon.name);
  const kind: Kind = coupon.discountType ?? 'percent';
  const perCan = kind === 'percent' && (coupon.packOffers?.length ?? 0) > 0;
  const [pct, setPct] = useState(String(kind === 'flat' ? (coupon.discountRupees ?? 0) : coupon.discountPct));
  const [offers, setOffers] = useState<Record<number, OfferDraft>>(
    Object.fromEntries((coupon.packOffers ?? []).map((f) => [f.qty, { type: f.type, value: String(f.value) }])),
  );
  const [fixed, setFixed] = useState<Record<number, string>>(
    Object.fromEntries((coupon.fixedPrices ?? []).map((f) => [f.qty, String(f.price)])),
  );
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
      const amount =
        kind === 'fixed'
          ? { fixedPrices: PACK_QTYS.map((q) => ({ qty: q, price: Number(fixed[q]) })) }
          : kind === 'flat'
            ? { discountRupees: Number(pct) }
            : perCan
              ? {
                  packOffers: PACK_QTYS.map((q) => ({
                    qty: q,
                    type: offers[q]?.type ?? 'percent',
                    value: Number(offers[q]?.value),
                  })),
                }
              : { discountPct: Number(pct) };
      await send(`/api/admin/coupons/${encodeURIComponent(coupon.code)}`, 'PATCH', {
        name: name.trim() || coupon.code,
        ...amount,
        ...(kind === 'fixed' || perCan ? {} : { packQty: packFromSelect(pack) }),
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
      {kind === 'fixed' && <FixedPriceInputs values={fixed} onChange={(q, v) => setFixed((f) => ({ ...f, [q]: v }))} />}
      {perCan && <PackOfferInputs values={offers} onChange={(q, v) => setOffers((f) => ({ ...f, [q]: v }))} />}
      {kind !== 'fixed' && !perCan && (
        <>
          <CouponPackSelect value={pack} onChange={setPack} />
          <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
            {kind === 'flat' ? 'Amount off (₹)' : 'Discount %'}
            <input
              className={CONTROL}
              type="number"
              min={1}
              max={kind === 'flat' ? 100000 : 90}
              value={pct}
              onChange={(e) => setPct(e.target.value)}
              required
            />
          </label>
        </>
      )}
      <LimitAndExpiry limit={limit} setLimit={setLimit} expires={expires} setExpires={setExpires} />
      <p className="mb-0 w-full text-caption text-ink-3">
        Discount type:{' '}
        {kind === 'fixed'
          ? 'fixed price for each pack'
          : kind === 'flat'
            ? 'flat amount off'
            : perCan
              ? 'set for each can'
              : 'percentage'}
        . It can&apos;t be changed after the coupon is created.
      </p>
      <button type="submit" className={BUTTON} disabled={busy}>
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
