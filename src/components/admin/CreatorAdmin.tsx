'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { send } from './api';
import { copyText } from '@/lib/clipboard';
import { useToast } from '@/components/ui/Toast';
import { CouponKindSelect, FixedPriceInputs, LimitAndExpiry, PackOfferInputs, type OfferDraft } from './CouponAdmin';
import { PACK_QTYS } from '@/config/pricing';
import { CONTROL } from '@/components/ui/controls';

const slugFrom = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);

type Kind = 'percent' | 'flat' | 'fixed';

/** Create a creator. Their link name and coupon are made together, with the same coupon options as the Coupons page. */
export function CreatorForm() {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [code, setCode] = useState('');
  const [kind, setKind] = useState<Kind>('percent');
  const [pct, setPct] = useState('10');
  const [offers, setOffers] = useState<Record<number, OfferDraft>>({});
  const [fixed, setFixed] = useState<Record<number, string>>({});
  const [limit, setLimit] = useState('');
  const [expires, setExpires] = useState('');
  const [destination, setDestination] = useState<'home' | 'checkout'>('checkout');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const finalSlug = slug || slugFrom(name);
    try {
      await send('/api/admin/creators', 'POST', {
        slug: finalSlug,
        name: name.trim(),
        couponCode: code.trim() ? code.trim().toUpperCase() : undefined,
        destination,
        discountType: kind,
        discountPct: undefined,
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
        usageLimit: limit ? Number(limit) : null,
        expiresOn: expires || null,
      });
      toast('Creator added');
      router.push(`/admin/creators/${finalSlug}`);
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not create the creator.' });
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mb-5 flex flex-wrap items-end gap-3.5" aria-label="Create a creator">
      <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
        Creator name
        <input
          className={CONTROL}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (!slugTouched) setSlug(slugFrom(e.target.value));
          }}
          placeholder="Riya Sharma"
          maxLength={80}
          required
        />
      </label>
      <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
        Link name (/c/…)
        <input
          className={CONTROL}
          value={slug}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
          }}
          placeholder="riya"
          maxLength={40}
          required
        />
      </label>
      <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
        Coupon code (blank = link name)
        <input
          className={CONTROL}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="RIYA"
          maxLength={30}
        />
      </label>
      <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
        Link leads to
        <select
          className={CONTROL}
          value={destination}
          onChange={(e) => setDestination(e.target.value as 'home' | 'checkout')}
        >
          <option value="checkout">Checkout (coupon applied)</option>
          <option value="home">Homepage</option>
        </select>
      </label>
      <CouponKindSelect value={kind} onChange={setKind} />
      {kind === 'percent' && (
        <PackOfferInputs values={offers} onChange={(q, v) => setOffers((f) => ({ ...f, [q]: v }))} />
      )}
      {kind === 'fixed' && <FixedPriceInputs values={fixed} onChange={(q, v) => setFixed((f) => ({ ...f, [q]: v }))} />}
      {kind === 'flat' && (
        <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
          Amount off the MRP (₹)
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
      )}
      <LimitAndExpiry limit={limit} setLimit={setLimit} expires={expires} setExpires={setExpires} />
      <button
        type="submit"
        className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-ink bg-ink text-white hover:bg-ink-hover"
        disabled={busy}
      >
        {busy ? 'Creating…' : 'Add creator'}
      </button>
      {msg && (
        <p role="status" className="mt-2.5 text-small text-red-deep" style={{ width: '100%' }}>
          {msg.text}
        </p>
      )}
    </form>
  );
}

/** Edit a creator's name and whether their link is live. Their coupon is edited separately. */
export function CreatorEditForm({ slug, name, active }: { slug: string; name: string; active: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [n, setN] = useState(name);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(patch: Record<string, unknown>, okText: string) {
    setBusy(true);
    setMsg(null);
    try {
      await send(`/api/admin/creators/${encodeURIComponent(slug)}`, 'PATCH', patch);
      setMsg({ ok: true, text: okText });
      toast(okText);
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not save.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4">
      <form
        className="mb-5 flex flex-wrap items-end gap-3.5"
        onSubmit={(e) => {
          e.preventDefault();
          void save({ name: n.trim() }, 'Saved.');
        }}
      >
        <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
          Name
          <input className={CONTROL} value={n} onChange={(e) => setN(e.target.value)} maxLength={80} required />
        </label>
        <button
          type="submit"
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-ink bg-ink text-white hover:bg-ink-hover"
          disabled={busy}
        >
          Save
        </button>
        <button
          type="button"
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-line-strong bg-transparent text-ink hover:border-ink hover:bg-white"
          disabled={busy}
          onClick={() => void save({ active: !active }, active ? 'Link switched off.' : 'Link switched on.')}
        >
          {active ? 'Switch link off' : 'Switch link on'}
        </button>
      </form>
      {msg && (
        <p role="status" className={msg.ok ? 'mt-2.5 text-small text-success' : 'mt-2.5 text-small text-red-deep'}>
          {msg.text}
        </p>
      )}
    </div>
  );
}

/** The creator's one link, for their bio and stories. Copy it from here. */
export function CreatorLink({ siteUrl, slug }: { siteUrl: string; slug: string }) {
  const url = `${siteUrl.replace(/\/$/, '')}/c/${slug}`;
  return <CopyBox url={url} />;
}

/** A link with a copy button. Shows a toast when copied, and reports if the browser refused. */
export function CopyBox({ url }: { url: string }) {
  const toast = useToast();
  async function copy() {
    const ok = await copyText(url);
    toast(ok ? 'Link copied' : 'Could not copy. Select the link and copy it manually.', ok ? 'ok' : 'error');
  }
  return (
    <div className="flex flex-wrap items-center gap-3 break-all rounded-[20px] border border-line-strong bg-white py-3.5 pl-5 pr-3.5 text-small">
      <code className="min-w-0 flex-[1_1_220px] font-sans">{url}</code>
      <button
        type="button"
        onClick={copy}
        className="inline-flex cursor-pointer items-center rounded-(--radius-pill) bg-ink px-5 py-2.5 font-sans text-small font-medium text-white"
      >
        Copy link
      </button>
    </div>
  );
}
