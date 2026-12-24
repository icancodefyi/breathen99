'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { send } from './api';
import { CopyBox } from './CreatorAdmin';
import { copyText } from '@/lib/clipboard';
import { useToast } from '@/components/ui/Toast';
import { CONTROL } from '@/components/ui/controls';

const BTN =
  'inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-(--radius-pill) border px-5 py-2.5 font-sans text-small font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50';
const GHOST = `${BTN} border-line-strong bg-transparent text-ink hover:border-ink hover:bg-white`;

/** The creator's dashboard link and password, to send to them. Shown under their bio link. */
export default function CreatorLogin({
  siteUrl,
  slug,
  password,
  canManage,
}: {
  siteUrl: string;
  slug: string;
  /** Null when it cannot be read back. */
  password: string | null;
  /** Only the full admin sees and changes the password. */
  canManage: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [shown, setShown] = useState(false);
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);

  async function copy() {
    const ok = await copyText(password!);
    toast(ok ? 'Password copied' : 'Could not copy. Show the password and copy it manually.', ok ? 'ok' : 'error');
  }

  async function save(body: { password?: string }, done: string) {
    setBusy(true);
    try {
      await send(`/api/admin/creators/${encodeURIComponent(slug)}/password`, 'POST', body);
      setNext('');
      toast(done);
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save the password.', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-7 border-t border-line pt-6">
      <h3 className="mb-2 mt-0 text-body font-medium text-ink">Creator&apos;s dashboard</h3>
      <p className="mb-3 mt-0 text-caption text-ink-3">
        The creator opens this link and enters their password to see their numbers.
      </p>
      <CopyBox url={`${siteUrl.replace(/\/$/, '')}/creators/${slug}`} />

      {canManage && (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-[20px] border border-line-strong bg-white py-3.5 pl-5 pr-3.5 text-small">
            <span className="min-w-0 flex-[1_1_200px] break-all">
              Password:{' '}
              {password ? (
                <strong>{shown ? password : '••••••••••'}</strong>
              ) : (
                <span className="text-ink-3">cannot be shown. Set a new one below.</span>
              )}
            </span>
            {password && (
              <span className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShown((s) => !s)}
                  aria-label={shown ? 'Hide password' : 'Show password'}
                  title={shown ? 'Hide password' : 'Show password'}
                  className={GHOST}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                    <circle cx="12" cy="12" r="3" />
                    {shown && <path d="M4 4l16 16" />}
                  </svg>
                </button>
                <button type="button" onClick={copy} className={`${BTN} border-ink bg-ink text-white`}>
                  Copy
                </button>
              </span>
            )}
          </div>

          <details className="mt-3">
            <summary className="cursor-pointer text-caption text-ink-3">Change password</summary>
            <form
              className="mt-3 flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                void save({ password: next }, 'Password changed.');
              }}
            >
              <label className="flex min-w-0 flex-col gap-2 text-caption font-medium text-ink">
                New password (10 characters or more)
                <input
                  className={CONTROL}
                  value={next}
                  onChange={(e) => setNext(e.target.value)}
                  minLength={10}
                  maxLength={200}
                  autoComplete="off"
                  required
                />
              </label>
              <button type="submit" disabled={busy} className={`${BTN} border-ink bg-ink text-white`}>
                Save
              </button>
              <button type="button" disabled={busy} onClick={() => void save({}, 'Password reset.')} className={GHOST}>
                Use the name-based one
              </button>
            </form>
          </details>
        </>
      )}
    </div>
  );
}
