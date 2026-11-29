'use client';
import { useState } from 'react';
import Field from '@/components/ui/Field';
import { Caption, H3 } from '@/components/ui/Type';
import { contactSchema, type ContactTopic } from '@/lib/validation/contact';

type Values = {
  name: string;
  email: string;
  phone: string;
  topic: ContactTopic | '';
  message: string;
  website: string;
};
type Errors = Partial<Record<keyof Values | 'form', string>>;

const EMPTY: Values = { name: '', email: '', phone: '', topic: '', message: '', website: '' };

/** Checks the form with the same schema the server uses, so the messages match. */
function check(values: Values): Errors {
  const parsed = contactSchema.safeParse({ ...values, topic: values.topic || undefined });
  if (parsed.success) return {};
  const out: Errors = {};
  for (const issue of parsed.error.issues) {
    const key = (issue.path[0] as keyof Values) ?? 'form';
    out[key] ??= issue.message;
  }
  return out;
}

export default function ContactForm() {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const found = check(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      document.getElementById(Object.keys(found)[0])?.focus();
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors({ form: data.error || 'We could not send your message. Please try again or WhatsApp us.' });
        return;
      }
      setDone(true);
    } catch {
      setErrors({ form: 'Network error. Please check your connection and try again.' });
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div role="status" className="rounded-(--radius-card) bg-surface p-[clamp(24px,3vw,36px)]">
        <H3 className="mb-2.5">Thank you, we have your message.</H3>
        <p className="m-0 text-ink-2">
          We usually reply within one working day. For anything urgent, WhatsApp is quickest.
        </p>
      </div>
    );
  }

  return (
    <form className="grid gap-5" onSubmit={submit} noValidate aria-label="Contact form">
      <div className="grid gap-5 md:grid-cols-2">
        <Field id="name" label="Full name" required error={errors.name}>
          {(p) => (
            <input {...p} type="text" autoComplete="name" value={values.name} onChange={set('name')} maxLength={100} />
          )}
        </Field>
        <Field id="topic" label="What is this about?" required error={errors.topic}>
          {(p) => (
            <select {...p} value={values.topic} onChange={set('topic')}>
              <option value="">Choose one</option>
              <option value="order">About an order</option>
              <option value="partnership">Partnership or collaboration</option>
              <option value="other">Something else</option>
            </select>
          )}
        </Field>
        <Field id="email" label="Email" hint="Add an email or a mobile number, or both." error={errors.email}>
          {(p) => (
            <input
              {...p}
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={set('email')}
              maxLength={200}
            />
          )}
        </Field>
        <Field id="phone" label="Mobile number (optional)" prefix="+91" error={errors.phone}>
          {(p) => (
            <input
              {...p}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              value={values.phone}
              onChange={set('phone')}
            />
          )}
        </Field>
      </div>

      <Field id="message" label="Message" required error={errors.message}>
        {(p) => <textarea {...p} rows={5} value={values.message} onChange={set('message')} maxLength={2000} />}
      </Field>

      {/* Hidden from people and screen readers. Bots tend to fill it in. */}
      <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden="true">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={values.website} onChange={set('website')} />
        </label>
      </div>

      <Caption className="leading-[1.6]">
        We use your details only to reply to you. We do not share them or add you to a mailing list. Read our{' '}
        <a href="/privacy-policy" className="text-ink underline">
          Privacy Policy
        </a>
        .
      </Caption>

      {errors.form && (
        <p className="m-0 text-small text-red-deep" role="alert">
          {errors.form}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="w-fit cursor-pointer rounded-(--radius-pill) bg-ink px-[var(--btn-pad-x)] py-[var(--btn-pad-y)] font-sans text-(length:--fs-body) font-medium text-white transition-[background-color,transform] duration-300 ease-[var(--ease-out)] hover:-translate-y-px hover:bg-ink-hover disabled:cursor-wait disabled:opacity-60"
      >
        {busy ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
