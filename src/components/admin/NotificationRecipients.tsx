'use client';
import { useState } from 'react';
import { CONTROL } from '@/components/ui/controls';
import { useToast } from '@/components/ui/Toast';
import { send } from './api';

const BTN =
  'inline-flex cursor-pointer items-center justify-center rounded-(--radius-pill) border border-ink bg-ink px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium text-white transition-colors duration-300 hover:bg-ink-hover disabled:cursor-not-allowed disabled:opacity-50';
const BTN_GHOST =
  'inline-flex cursor-pointer items-center rounded-(--radius-pill) border border-line-strong bg-transparent px-3 py-1.5 font-sans text-caption font-medium text-ink transition-colors duration-300 hover:border-ink hover:bg-white';

/** The team addresses that get order alerts and contact messages. Saved in the database. */
export default function NotificationRecipients({ initial }: { initial: string[] }) {
  const toast = useToast();
  const [emails, setEmails] = useState<string[]>(initial);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function add() {
    const value = draft.trim().toLowerCase();
    if (!value) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError('Enter a valid email address.');
      return;
    }
    if (emails.includes(value)) {
      setError('That address is already on the list.');
      return;
    }
    setEmails([...emails, value]);
    setDraft('');
    setError('');
  }

  async function save() {
    setBusy(true);
    setError('');
    try {
      await send('/api/admin/notifications', 'PUT', { emails });
      toast('Notification list saved');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not save the list.';
      setError(message);
      toast(message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-0 flex-1 flex-col gap-2 text-caption font-medium text-ink">
          Add an email address
          <input
            className={CONTROL}
            type="email"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                add();
              }
            }}
            placeholder="team@breathen99.com"
          />
        </label>
        <button type="button" onClick={add} className={BTN_GHOST + ' py-3 px-5 text-small'}>
          Add
        </button>
      </div>

      {emails.length === 0 ? (
        <p className="m-0 text-ink-3">No one is on the list yet. Add the addresses that should get order alerts.</p>
      ) : (
        <ul className="m-0 grid list-none gap-2 p-0">
          {emails.map((e) => (
            <li key={e} className="flex items-center justify-between gap-3 rounded-[20px] bg-white px-5 py-3">
              <span className="break-all">{e}</span>
              <button type="button" className={BTN_GHOST} onClick={() => setEmails(emails.filter((x) => x !== e))}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="m-0 text-small text-red-deep">
          {error}
        </p>
      )}

      <div>
        <button type="button" onClick={save} disabled={busy} className={BTN}>
          {busy ? 'Saving…' : 'Save list'}
        </button>
      </div>
    </div>
  );
}
