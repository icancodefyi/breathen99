'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { send } from './api';
import { CONTROL, SELECT } from '@/components/ui/controls';
import { useToast } from '@/components/ui/Toast';
import { copyText } from '@/lib/clipboard';

const FIELD = 'flex min-w-0 flex-col gap-2 text-caption font-medium tracking-[-0.005em] text-ink';
const BTN =
  'inline-flex cursor-pointer items-center justify-center rounded-(--radius-pill) border border-ink bg-ink px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium text-white transition-colors duration-300 hover:bg-ink-hover disabled:cursor-not-allowed disabled:opacity-50';
const BTN_GHOST =
  'inline-flex cursor-pointer items-center justify-center rounded-(--radius-pill) border border-line-strong bg-transparent px-4 py-2 font-sans text-small font-medium text-ink transition-colors duration-300 hover:border-ink hover:bg-white disabled:opacity-50';

/** Copies a link and tells the admin with a toast. */
export function CopyButton({ url, label = 'Copy' }: { url: string; label?: string }) {
  const toast = useToast();
  async function copy() {
    const ok = await copyText(url);
    toast(ok ? 'Link copied' : 'Could not copy. Select the link and copy it manually.', ok ? 'ok' : 'error');
  }
  return (
    <button type="button" onClick={copy} className={BTN_GHOST}>
      {label}
    </button>
  );
}

/** Create a tracking link. The admin answers four plain questions; the technical tags are worked out here. */
export function TrackingLinkForm({ siteUrl }: { siteUrl: string }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState('');
  const [campaign, setCampaign] = useState('');
  const [destination, setDestination] = useState<'home' | 'checkout'>('home');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const shared = platform.trim();
    try {
      const data = await send('/api/admin/links', 'POST', {
        name,
        platform: shared,
        utmSource: shared.toLowerCase().replace(/\s+/g, '-'),
        utmMedium: shared.toLowerCase() === 'email' ? 'email' : 'social',
        utmCampaign: campaign.trim() ? campaign.trim().toLowerCase().replace(/\s+/g, '-') : '',
        destination,
      });
      setCreated(`${siteUrl.replace(/\/$/, '')}/t/${data.slug}`);
      setName('');
      setPlatform('');
      setCampaign('');
      toast('Link created');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the link.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5" aria-label="Create a link">
      <div className="grid gap-5 md:grid-cols-2">
        <label className={FIELD}>
          What is this link for?
          <input
            className={CONTROL}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Diwali sale post"
            maxLength={80}
            required
          />
        </label>
        <label className={FIELD}>
          Where will you share it?
          <input
            className={CONTROL}
            list="share-places"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            placeholder="Instagram, WhatsApp, Email…"
            maxLength={40}
            required
          />
          <datalist id="share-places">
            {['Instagram', 'WhatsApp', 'Telegram', 'Email', 'Facebook', 'YouTube', 'Website'].map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
        </label>
        <label className={FIELD}>
          Campaign name (optional)
          <input
            className={CONTROL}
            value={campaign}
            onChange={(e) => setCampaign(e.target.value)}
            placeholder="Diwali 2026"
            maxLength={60}
          />
        </label>
        <label className={FIELD}>
          Where should it take people?
          <select
            className={SELECT}
            value={destination}
            onChange={(e) => setDestination(e.target.value as 'home' | 'checkout')}
          >
            <option value="home">The home page</option>
            <option value="checkout">The checkout</option>
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={busy} className={BTN}>
          {busy ? 'Creating…' : 'Create link'}
        </button>
        {error && (
          <p role="alert" className="m-0 text-small text-red-deep">
            {error}
          </p>
        )}
      </div>
      {created && (
        <div className="flex flex-wrap items-center gap-3 rounded-[20px] border border-line-strong bg-white py-3.5 pl-5 pr-3.5 text-small">
          <code className="min-w-0 flex-[1_1_220px] break-all font-sans">{created}</code>
          <CopyButton url={created} label="Copy link" />
        </div>
      )}
    </form>
  );
}

/** Switch a tracking link on or off without losing its history. */
export function TrackingLinkToggle({ slug, active }: { slug: string; active: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    try {
      await send(`/api/admin/links/${slug}`, 'PATCH', { active: !active });
      toast(active ? 'Link turned off' : 'Link turned on');
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not update the link.', 'error');
    } finally {
      setBusy(false);
    }
  }
  return (
    <button type="button" onClick={toggle} disabled={busy} className={BTN_GHOST}>
      {active ? 'Turn off' : 'Turn on'}
    </button>
  );
}
