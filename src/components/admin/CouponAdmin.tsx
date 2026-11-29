'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './admin.module.css';

function todayIst(): string {
  // en-CA formats as YYYY-MM-DD, which is what a date input expects.
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

async function send(url: string, method: string, body: unknown) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}

/** Create a coupon. The server does all the checking; this just sends the form. */
export function CouponForm() {
  const router = useRouter();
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
    try {
      await send('/api/admin/coupons', 'POST', {
        code,
        discountPct: Number(pct),
        usageLimit: limit ? Number(limit) : null,
        expiresOn: expires || null,
      });
      setMsg({ ok: true, text: `Coupon ${code.trim().toUpperCase()} created.` });
      setCode('');
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not create the coupon.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={styles.filters} aria-label="Create a coupon">
      <label className={styles.field}>
        Code
        <input
          className={styles.input}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="SUMMER10"
          maxLength={30}
          required
        />
      </label>
      <label className={styles.field}>
        Discount %
        <input
          className={styles.input}
          type="number"
          min={1}
          max={90}
          value={pct}
          onChange={(e) => setPct(e.target.value)}
          required
        />
      </label>
      <label className={styles.field}>
        Max uses (blank = no limit)
        <input
          className={styles.input}
          type="number"
          min={1}
          value={limit}
          onChange={(e) => setLimit(e.target.value)}
        />
      </label>
      <label className={styles.field}>
        Expires on (blank = never)
        <input
          className={styles.input}
          type="date"
          min={todayIst()}
          value={expires}
          onChange={(e) => setExpires(e.target.value)}
        />
      </label>
      <button type="submit" className={styles.btn} disabled={busy}>
        {busy ? 'Creating…' : 'Create coupon'}
      </button>
      {msg && (
        <p role="status" className={msg.ok ? styles.ok : styles.error} style={{ width: '100%' }}>
          {msg.text}
        </p>
      )}
    </form>
  );
}

/** Turn a coupon on or off without deleting it (so its usage history stays). */
export function CouponToggle({ code, active }: { code: string; active: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function toggle() {
    setBusy(true);
    setErr('');
    try {
      await send(`/api/admin/coupons/${encodeURIComponent(code)}`, 'PATCH', { active: !active });
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not update.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className={styles.btnGhost} onClick={toggle} disabled={busy}>
        {active ? 'Turn off' : 'Turn on'}
      </button>
      {err && <span className={styles.error}>{err}</span>}
    </>
  );
}
