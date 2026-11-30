'use client';
import { useEffect, useState } from 'react';
import { send } from './api';
import { CONTROL } from '@/components/ui/controls';

type Status = {
  configured: boolean;
  gmailUserSet: boolean;
  passwordSet: boolean;
  from: string | null;
  siteUrl: string;
};

const BTN =
  'inline-flex cursor-pointer items-center justify-center rounded-(--radius-pill) border border-ink bg-ink px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium text-white transition-colors duration-300 hover:bg-ink-hover disabled:cursor-not-allowed disabled:opacity-50';

/** Shows whether the server can send email, and sends a test to any address to see the real result. */
export default function EmailCheck({ defaultTo }: { defaultTo: string }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [to, setTo] = useState(defaultTo);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/admin/email', { cache: 'no-store' })
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);

  async function test() {
    setBusy(true);
    setResult(null);
    try {
      const data = await send('/api/admin/email', 'POST', { to });
      setResult(
        data.ok
          ? { ok: true, text: `Sent to ${to}. Check that inbox, and the spam folder.` }
          : { ok: false, text: `Not sent: ${data.error}` },
      );
    } catch (err) {
      setResult({ ok: false, text: err instanceof Error ? err.message : 'Could not send.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 border-t border-line pt-6">
      <h3 className="mb-3 text-h3 font-medium text-ink">Email check</h3>
      {status ? (
        <ul className="mb-4 flex list-none flex-col gap-1 p-0 text-small text-ink-2">
          <li>
            Email settings:{' '}
            {status.configured ? 'set' : 'MISSING: GMAIL_USER and GMAIL_APP_PASSWORD are not both set on this server'}
          </li>
          <li>Sending from: {status.from ?? 'not set'}</li>
          <li>Site address: {status.siteUrl}</li>
        </ul>
      ) : (
        <p className="mb-4 text-small text-ink-3">Checking the email settings…</p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-0 flex-1 flex-col gap-2 text-caption font-medium text-ink">
          Send a test to
          <input className={CONTROL} type="email" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <button type="button" className={BTN} onClick={test} disabled={busy || !to}>
          {busy ? 'Sending…' : 'Send test email'}
        </button>
      </div>
      {result && (
        <p role="status" className={`mt-3 text-small ${result.ok ? 'text-success' : 'text-red-deep'}`}>
          {result.text}
        </p>
      )}
    </div>
  );
}
