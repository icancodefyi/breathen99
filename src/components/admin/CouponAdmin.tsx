'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './admin.module.css';
import { send, todayIst } from './api';

export interface CouponFields {
  code: string;
  name: string;
  discountPct: number;
  usageLimit: number | null;
  /** YYYY-MM-DD in India, or null for never. */
  expiresOn: string | null;
  active: boolean;
}

/** Shared inputs for discount, usage limit and expiry. */
export function CouponFieldInputs(props: {
  pct: string;
  setPct: (v: string) => void;
  limit: string;
  setLimit: (v: string) => void;
  expires: string;
  setExpires: (v: string) => void;
}) {
  return (
    <>
      <label className={styles.field}>
        Discount %
        <input
          className={styles.input}
          type="number"
          min={1}
          max={90}
          value={props.pct}
          onChange={(e) => props.setPct(e.target.value)}
          required
        />
      </label>
      <label className={styles.field}>
        Max uses (blank = no limit)
        <input
          className={styles.input}
          type="number"
          min={1}
          value={props.limit}
          onChange={(e) => props.setLimit(e.target.value)}
        />
      </label>
      <label className={styles.field}>
        Expires on (blank = never)
        <input
          className={styles.input}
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
  const [name, setName] = useState('');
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
        name: name.trim() || undefined,
        discountPct: Number(pct),
        usageLimit: limit ? Number(limit) : null,
        expiresOn: expires || null,
      });
      setMsg({ ok: true, text: `Coupon ${code.trim().toUpperCase()} created.` });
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
    <form onSubmit={submit} className={styles.filters} aria-label="Create a coupon">
      <label className={styles.field}>
        Name
        <input
          className={styles.input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Diwali sale"
          maxLength={80}
        />
      </label>
      <label className={styles.field}>
        Code
        <input
          className={styles.input}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="DIWALI10"
          maxLength={30}
          required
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

/** Edit every editable field of a coupon. The code is fixed once created. */
export function CouponEditForm({ coupon }: { coupon: CouponFields }) {
  const router = useRouter();
  const [name, setName] = useState(coupon.name);
  const [pct, setPct] = useState(String(coupon.discountPct));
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
        discountPct: Number(pct),
        usageLimit: limit ? Number(limit) : null,
        expiresOn: expires || null,
      });
      setMsg({ ok: true, text: 'Saved.' });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not save.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={styles.filters} aria-label="Edit coupon">
      <label className={styles.field}>
        Name
        <input className={styles.input} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
      </label>
      <CouponFieldInputs
        pct={pct}
        setPct={setPct}
        limit={limit}
        setLimit={setLimit}
        expires={expires}
        setExpires={setExpires}
      />
      <button type="submit" className={styles.btn} disabled={busy}>
        {busy ? 'Saving…' : 'Save changes'}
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
