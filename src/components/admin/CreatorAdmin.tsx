'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { send } from './api';
import { CouponFieldInputs } from './CouponAdmin';
import { CONTROL } from '@/components/ui/controls';

const slugFrom = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);

/** Create a creator. Their link name and coupon are created together. */
export function CreatorForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [handle, setHandle] = useState('');
  const [code, setCode] = useState('');
  const [pct, setPct] = useState('10');
  const [limit, setLimit] = useState('');
  const [expires, setExpires] = useState('');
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
        handle: handle.trim() || null,
        couponCode: code.trim() ? code.trim().toUpperCase() : undefined,
        discountPct: Number(pct),
        usageLimit: limit ? Number(limit) : null,
        expiresOn: expires || null,
      });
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
        Instagram handle
        <input
          className={CONTROL}
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
          placeholder="@riya"
          maxLength={60}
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
      <CouponFieldInputs
        pct={pct}
        setPct={setPct}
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

/** Edit a creator's name, handle, and whether their link is live. Their coupon is edited separately. */
export function CreatorEditForm({
  slug,
  name,
  handle,
  active,
}: {
  slug: string;
  name: string;
  handle: string | null;
  active: boolean;
}) {
  const router = useRouter();
  const [n, setN] = useState(name);
  const [h, setH] = useState(handle ?? '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(patch: Record<string, unknown>, okText: string) {
    setBusy(true);
    setMsg(null);
    try {
      await send(`/api/admin/creators/${encodeURIComponent(slug)}`, 'PATCH', patch);
      setMsg({ ok: true, text: okText });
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
          void save({ name: n.trim(), handle: h.trim() || null }, 'Saved.');
        }}
      >
        <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
          Name
          <input className={CONTROL} value={n} onChange={(e) => setN(e.target.value)} maxLength={80} required />
        </label>
        <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
          Instagram handle
          <input className={CONTROL} value={h} onChange={(e) => setH(e.target.value)} maxLength={60} />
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

/** Builds the link to put in a story or bio, with UTM tags so each post is tracked separately. */
export function LinkBuilder({ siteUrl, slug }: { siteUrl: string; slug: string }) {
  const [source, setSource] = useState('instagram');
  const [medium, setMedium] = useState('story');
  const [campaign, setCampaign] = useState('');
  const [copied, setCopied] = useState(false);

  const params = new URLSearchParams();
  if (source.trim()) params.set('utm_source', source.trim().toLowerCase());
  if (medium.trim()) params.set('utm_medium', medium.trim().toLowerCase());
  if (campaign.trim()) params.set('utm_campaign', campaign.trim().toLowerCase());
  const qs = params.toString();
  const url = `${siteUrl.replace(/\/$/, '')}/c/${slug}${qs ? `?${qs}` : ''}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="grid gap-4">
      <div className="mb-5 flex flex-wrap items-end gap-3.5">
        <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
          utm_source
          <input className={CONTROL} value={source} onChange={(e) => setSource(e.target.value)} />
        </label>
        <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
          utm_medium
          <input className={CONTROL} value={medium} onChange={(e) => setMedium(e.target.value)} />
        </label>
        <label className="flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink">
          utm_campaign (optional)
          <input
            className={CONTROL}
            value={campaign}
            onChange={(e) => setCampaign(e.target.value)}
            placeholder="diwali-reel"
          />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3 break-all rounded-[20px] border border-line-strong bg-white py-3.5 pl-5 pr-3.5 text-small [&_code]:min-w-0 [&_code]:flex-[1_1_220px] [&_code]:font-sans">
        <code>{url}</code>
        <button
          type="button"
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-ink bg-ink text-white hover:bg-ink-hover"
          onClick={copy}
        >
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>
    </div>
  );
}
