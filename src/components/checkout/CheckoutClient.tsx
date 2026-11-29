'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Script from 'next/script';
import { useRouter } from 'next/navigation';
import { siteConfig } from '@/config/site';
import { INDIAN_STATES } from '@/config/states';
import { calcPrices, type PriceTable } from '@/lib/pricing';
import { customerSchema } from '@/lib/validation/order';
import Field from '@/components/ui/Field';
import { Tm } from '@/components/ui/Tm';
import CheckoutHeader from './CheckoutHeader';
import styles from './CheckoutClient.module.css';

const RAZORPAY_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

interface StorefrontPack {
  qty: number;
  price: number;
  mrp: number;
  label: string;
  image: string;
}
interface Storefront {
  packs: StorefrontPack[];
}

/** Until the live prices arrive, show the built-in defaults; the server re-prices every order anyway. */
const FALLBACK: Storefront = {
  packs: [
    { qty: 1, mrp: 900, price: 495, label: '1 can', image: '/assets/brand/packs/pack-1.jpg' },
    { qty: 2, mrp: 1800, price: 1215, label: 'Pack of 2', image: '/assets/brand/packs/pack-2.jpg' },
    { qty: 3, mrp: 2700, price: 1640, label: 'Pack of 3', image: '/assets/brand/packs/pack-3.jpg' },
    { qty: 6, mrp: 5400, price: 2700, label: 'Pack of 6', image: '/assets/brand/packs/pack-6.jpg' },
  ],
};

type FieldName = 'name' | 'phone' | 'email' | 'address' | 'city' | 'pin' | 'state';
type FormState = Record<FieldName, string>;
type FieldErrors = Partial<Record<FieldName, string>>;

const FIELD_ORDER: FieldName[] = ['name', 'phone', 'email', 'address', 'city', 'pin', 'state'];
const EMPTY_FORM: FormState = { name: '', phone: '', email: '', address: '', city: '', pin: '', state: '' };

/** One rulebook: the browser checks fields with the same schema the server enforces. */
function validateField(name: FieldName, value: string): string {
  const result = customerSchema.shape[name].safeParse(value);
  return result.success ? '' : (result.error.issues[0]?.message ?? 'Please check this field');
}

interface CreatedOrder {
  publicId: string;
  razorpayOrderId: string;
  amount: number;
  keyId: string;
}

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open(): void;
  on(event: 'payment.failed', cb: (r: { error: { description?: string } }) => void): void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

type Phase = 'idle' | 'starting' | 'paying' | 'confirming';

async function api<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || 'Something went wrong. Please try again.');
  return data as T;
}

function Lock() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2.75" y="7" width="10.5" height="6.75" rx="1.75" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export type LinkCoupon = { code: string; pct: number };

export default function CheckoutClient({
  initialCoupon = null,
  initialCouponInput = '',
}: {
  initialCoupon?: LinkCoupon | null;
  initialCouponInput?: string;
}) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});

  // A creator link arrives with ?coupon=CODE; the server checks it and passes the result in here.
  const fromLink = Boolean(initialCouponInput);
  const [couponOpen, setCouponOpen] = useState(fromLink);
  const [couponInput, setCouponInput] = useState(initialCouponInput ?? '');
  const [coupon, setCoupon] = useState<{ code: string; pct: number } | null>(initialCoupon ?? null);
  const [couponMsg, setCouponMsg] = useState(fromLink && !initialCoupon ? 'This code is invalid or has expired.' : '');
  const [couponChecking, setCouponChecking] = useState(false);

  const [phase, setPhase] = useState<Phase>('idle');
  const [payError, setPayError] = useState('');
  const [scriptFailed, setScriptFailed] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [store, setStore] = useState<Storefront>(FALLBACK);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/pricing', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: Storefront | null) => {
        if (!cancelled && data?.packs?.length) {
          setStore(data);
        }
      })
      .catch(() => {
        // Keep the defaults on screen; the server still prices the order from the database.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const table: PriceTable = {
    packs: store.packs.map((p) => ({ qty: p.qty, price: p.price, mrp: p.mrp })),
  };
  const currentPack = store.packs.find((p) => p.qty === qty) ?? store.packs[0];

  // Re-use the same server order while nothing has changed, so retrying after closing the
  // payment window does not leave a pile of half-created orders behind.
  const orderRef = useRef<{ key: string; order: CreatedOrder } | null>(null);

  const price = calcPrices(table, qty, coupon?.pct ?? 0);
  // MRP is the reference price, set per pack in the admin. The discount is the gap to the offer price.
  const mrpTotal = price.mrpTotal;
  const discountAmt = Math.max(0, mrpTotal - price.packPrice);
  const busy = phase !== 'idle';

  const setField = (name: FieldName, value: string) => {
    setForm((f) => ({ ...f, [name]: value }));
    // Once a field shows an error, re-check it as the buyer types so it clears the moment it is right.
    if (errors[name]) setErrors((e) => ({ ...e, [name]: validateField(name, value) }));
  };

  const blurField = (name: FieldName) => {
    if (form[name] === '' && !errors[name]) return; // do not nag about fields they have not reached yet
    setErrors((e) => ({ ...e, [name]: validateField(name, form[name]) }));
  };

  const validateAll = () => {
    const next: FieldErrors = {};
    for (const n of FIELD_ORDER) {
      const message = validateField(n, form[n]);
      if (message) next[n] = message;
    }
    setErrors(next);
    const first = FIELD_ORDER.find((n) => next[n]);
    if (first) {
      const el = document.getElementById(`f-${first}`);
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      el?.focus({ preventScroll: true });
    }
    return !first;
  };

  const applyCode = async (raw: string) => {
    const code = raw.trim().toUpperCase();
    if (!code) {
      setCouponMsg('Enter a code to apply.');
      return;
    }
    setCouponChecking(true);
    setCouponMsg('');
    try {
      const data = await api<{ valid: boolean; discountPct?: number; message?: string }>('/api/coupons/validate', {
        code,
      });
      if (data.valid && data.discountPct) {
        setCoupon({ code, pct: data.discountPct });
      } else {
        setCouponMsg(data.message || 'This code is invalid or has expired.');
      }
    } catch (e) {
      setCouponMsg(e instanceof Error ? e.message : 'Could not check the code. Please try again.');
    } finally {
      setCouponChecking(false);
    }
  };

  const applyCoupon = () => applyCode(couponInput);

  const removeCoupon = () => {
    setCoupon(null);
    setCouponInput('');
    setCouponMsg('');
  };

  const handlePay = async () => {
    if (busy) return;
    setPayError('');
    if (!validateAll()) return;

    const Razorpay = window.Razorpay;
    if (!Razorpay) {
      setPayError(
        scriptFailed
          ? 'We could not load the secure payment window. Check your connection and refresh the page.'
          : 'The payment window is still loading. Please wait a moment and try again.',
      );
      return;
    }

    setPhase('starting');
    try {
      const payload = { customer: form, qty, couponCode: coupon?.code };
      const key = JSON.stringify(payload);
      const cached = orderRef.current?.key === key ? orderRef.current.order : null;
      // For a new order the server prices it again and creates the Razorpay order.
      const order = cached ?? (await api<CreatedOrder>('/api/orders', payload));
      if (!cached) orderRef.current = { key, order };

      const rzp = new Razorpay({
        key: order.keyId,
        order_id: order.razorpayOrderId,
        currency: 'INR',
        name: siteConfig.name,
        description: `breathEN × ${qty} can${qty > 1 ? 's' : ''}`,
        image: siteConfig.logo,
        prefill: {
          name: form.name.trim(),
          contact: form.phone.replace(/[\s-]/g, ''),
          ...(form.email.trim() ? { email: form.email.trim() } : {}),
        },
        theme: { color: '#e4231b' },
        modal: { ondismiss: () => setPhase((p) => (p === 'confirming' ? p : 'idle')) },
        handler: async (response: RazorpayResponse) => {
          setPhase('confirming');
          try {
            await api('/api/orders/verify', { orderId: order.publicId, ...response });
          } catch {
            // If this call fails, the server sync confirms the payment; the thank-you page shows the status.
          }
          router.push(`/thankyou?order=${order.publicId}`);
        },
      });
      rzp.on('payment.failed', (r) => {
        setPhase('idle');
        setPayError(
          `${r.error.description || 'The payment did not go through'}. You have not been charged — please try again.`,
        );
      });
      setPhase('paying');
      rzp.open();
    } catch (e) {
      setPhase('idle');
      setPayError(e instanceof Error ? e.message : 'Could not start the payment. Please try again.');
    }
  };

  const payLabel =
    phase === 'starting' ? 'Preparing secure payment…' : phase === 'paying' ? 'Complete the payment…' : null;

  const payButton = (
    <button type="submit" form="checkout-form" className={styles.pay} disabled={busy} aria-busy={busy}>
      {payLabel ? (
        <>
          <span className={styles.spinner} aria-hidden="true" />
          {payLabel}
        </>
      ) : (
        <>
          <Lock />
          Pay {inr(price.total)}
        </>
      )}
    </button>
  );

  const alert = payError || (scriptFailed ? 'The secure payment window could not be loaded. Please refresh.' : '');

  return (
    <>
      <Script src={RAZORPAY_SRC} strategy="afterInteractive" onError={() => setScriptFailed(true)} />

      <CheckoutHeader />

      <main className={styles.main}>
        <div className={styles.wrap}>
          <div className={styles.head}>
            <span className={styles.label}>Checkout</span>
            <h1 className={styles.title}>
              Complete your <span>order.</span>
            </h1>
          </div>

          <div className={styles.layout}>
            <form
              id="checkout-form"
              className={styles.form}
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void handlePay();
              }}
            >
              {/* 1 — Order */}
              <section className={styles.panel} aria-labelledby="s-order">
                <div className={styles.panelHead}>
                  <span className={styles.num} aria-hidden="true">
                    1
                  </span>
                  <h2 id="s-order" className={styles.panelTitle}>
                    Your order
                  </h2>
                </div>
                <fieldset className={styles.packs}>
                  <legend className={styles.packsLegend}>Choose your pack</legend>
                  {store.packs.map((p) => {
                    const selected = qty === p.qty;
                    return (
                      <label key={p.qty} className={`${styles.pack} ${selected ? styles.packOn : ''}`}>
                        <input
                          type="radio"
                          name="pack"
                          value={p.qty}
                          checked={selected}
                          onChange={() => setQty(p.qty)}
                          className={styles.packInput}
                        />
                        <span className={styles.packImg}>
                          <Image src={p.image} alt="" width={400} height={400} sizes="(max-width: 560px) 45vw, 180px" />
                        </span>
                        <span className={styles.packName}>{p.label}</span>
                        <span className={styles.packPrices}>
                          <s className={styles.packMrp}>{inr(p.mrp)}</s>
                          <span className={styles.packPrice}>{inr(p.price)}</span>
                          {p.mrp - p.price > 0 && (
                            <span className={styles.packOff}>
                              Save {inr(p.mrp - p.price)} · {Math.round(((p.mrp - p.price) / p.mrp) * 100)}%
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </fieldset>
                <p className={styles.packNote}>Delivery is free on every pack.</p>
              </section>

              {/* 2 — Contact */}
              <section className={styles.panel} aria-labelledby="s-contact">
                <div className={styles.panelHead}>
                  <span className={styles.num} aria-hidden="true">
                    2
                  </span>
                  <h2 id="s-contact" className={styles.panelTitle}>
                    Contact details
                  </h2>
                </div>
                <div className={styles.stack}>
                  <Field id="f-name" label="Full name" required error={errors.name}>
                    {(p) => (
                      <input
                        {...p}
                        type="text"
                        name="name"
                        autoComplete="name"
                        value={form.name}
                        onChange={(e) => setField('name', e.target.value)}
                        onBlur={() => blurField('name')}
                        placeholder="Rahul Sharma"
                      />
                    )}
                  </Field>
                  <div className={styles.grid2}>
                    <Field
                      id="f-phone"
                      label="Mobile number"
                      required
                      prefix="+91"
                      error={errors.phone}
                      hint="For delivery updates only"
                    >
                      {(p) => (
                        <input
                          {...p}
                          type="tel"
                          name="tel"
                          autoComplete="tel-national"
                          inputMode="numeric"
                          value={form.phone}
                          onChange={(e) => setField('phone', e.target.value)}
                          onBlur={() => blurField('phone')}
                          placeholder="98765 43210"
                          maxLength={11}
                        />
                      )}
                    </Field>
                    <Field
                      id="f-email"
                      label="Email"
                      error={errors.email}
                      hint="Optional. We’ll send your order confirmation here"
                    >
                      {(p) => (
                        <input
                          {...p}
                          type="email"
                          name="email"
                          autoComplete="email"
                          inputMode="email"
                          value={form.email}
                          onChange={(e) => setField('email', e.target.value)}
                          onBlur={() => blurField('email')}
                          placeholder="you@email.com"
                        />
                      )}
                    </Field>
                  </div>
                </div>
              </section>

              {/* 3 — Delivery */}
              <section className={styles.panel} aria-labelledby="s-delivery">
                <div className={styles.panelHead}>
                  <span className={styles.num} aria-hidden="true">
                    3
                  </span>
                  <h2 id="s-delivery" className={styles.panelTitle}>
                    Delivery address
                  </h2>
                </div>
                <div className={styles.stack}>
                  <Field id="f-address" label="Address" required error={errors.address}>
                    {(p) => (
                      <textarea
                        {...p}
                        name="address"
                        autoComplete="street-address"
                        value={form.address}
                        onChange={(e) => setField('address', e.target.value)}
                        onBlur={() => blurField('address')}
                        placeholder="Flat / house no., street, area, landmark"
                      />
                    )}
                  </Field>
                  <div className={styles.grid2}>
                    <Field id="f-city" label="City" required error={errors.city}>
                      {(p) => (
                        <input
                          {...p}
                          type="text"
                          name="city"
                          autoComplete="address-level2"
                          value={form.city}
                          onChange={(e) => setField('city', e.target.value)}
                          onBlur={() => blurField('city')}
                          placeholder="Mumbai"
                        />
                      )}
                    </Field>
                    <Field id="f-pin" label="PIN code" required error={errors.pin}>
                      {(p) => (
                        <input
                          {...p}
                          type="text"
                          name="postal-code"
                          autoComplete="postal-code"
                          inputMode="numeric"
                          value={form.pin}
                          onChange={(e) => setField('pin', e.target.value)}
                          onBlur={() => blurField('pin')}
                          placeholder="400001"
                          maxLength={6}
                        />
                      )}
                    </Field>
                  </div>
                  <Field id="f-state" label="State" required error={errors.state}>
                    {(p) => (
                      <select
                        {...p}
                        name="state"
                        autoComplete="address-level1"
                        value={form.state}
                        onChange={(e) => setField('state', e.target.value)}
                        onBlur={() => blurField('state')}
                      >
                        <option value="">Select your state</option>
                        {INDIAN_STATES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    )}
                  </Field>
                </div>
              </section>

              {/* 4 — Coupon */}
              <section className={styles.panel} aria-labelledby="s-coupon">
                <div className={styles.panelHead}>
                  <span className={styles.num} aria-hidden="true">
                    4
                  </span>
                  <h2 id="s-coupon" className={styles.panelTitle}>
                    Offer code
                  </h2>
                  <span className={styles.optional}>Optional</span>
                </div>
                {coupon ? (
                  <div className={styles.chip}>
                    <span>
                      <strong>{coupon.code}</strong> · {coupon.pct}% off applied
                    </span>
                    <button type="button" onClick={removeCoupon}>
                      Remove
                    </button>
                  </div>
                ) : couponOpen ? (
                  <>
                    <div className={styles.couponRow}>
                      <input
                        type="text"
                        aria-label="Offer code"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter your code"
                        maxLength={30}
                        autoComplete="off"
                        autoCapitalize="characters"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault(); // do not submit the order form
                            void applyCoupon();
                          }
                        }}
                      />
                      <button
                        type="button"
                        className={styles.couponBtn}
                        onClick={applyCoupon}
                        disabled={couponChecking}
                      >
                        {couponChecking ? 'Checking…' : 'Apply'}
                      </button>
                    </div>
                    <p className={styles.couponMsg} role="status" aria-live="polite">
                      {couponMsg}
                    </p>
                  </>
                ) : (
                  <button type="button" className={styles.couponToggle} onClick={() => setCouponOpen(true)}>
                    I have a code
                  </button>
                )}
              </section>

              <p className={styles.legal}>
                By placing your order you agree to our <Link href="/terms">Terms</Link>,{' '}
                <Link href="/privacy-policy">Privacy Policy</Link>, <Link href="/refund-policy">Refund Policy</Link> and{' '}
                <Link href="/shipping-policy">Shipping Policy</Link>.
              </p>
            </form>

            {/* Order summary: always visible on desktop, a tap-to-open bar on phones */}
            <aside className={styles.aside} aria-label="Order summary">
              <button
                type="button"
                className={styles.summaryToggle}
                aria-expanded={summaryOpen}
                aria-controls="order-summary"
                onClick={() => setSummaryOpen((o) => !o)}
              >
                <span>
                  {summaryOpen ? 'Hide' : 'Show'} order summary <Chevron />
                </span>
                <span>{inr(price.total)}</span>
              </button>
              <div id="order-summary" className={styles.summary} data-open={summaryOpen}>
                <h2 className={styles.summaryTitle}>Order summary</h2>
                <div className={styles.sumProduct}>
                  <div className={styles.sumThumb}>
                    <Image src={currentPack.image} alt="" width={160} height={160} />
                  </div>
                  <div>
                    <p className={styles.sumName}>
                      breathEN
                      <Tm /> Oxygen Canister
                    </p>
                    <p className={styles.sumQty}>
                      {qty} can{qty > 1 ? 's' : ''} · {inr(price.packPrice)}
                    </p>
                  </div>
                </div>

                <ul className={styles.lines}>
                  <li className={styles.line}>
                    <span>{price.label}</span>
                    <b>{inr(price.packPrice)}</b>
                  </li>
                  <li className={styles.line}>
                    <span>MRP ({price.label})</span>
                    <b className={styles.mrpStrike}>{inr(mrpTotal)}</b>
                  </li>
                  {discountAmt > 0 && (
                    <li className={`${styles.line} ${styles.save}`}>
                      <span>Discount</span>
                      <b>−{inr(discountAmt)}</b>
                    </li>
                  )}
                  {coupon && price.couponAmt > 0 && (
                    <li className={`${styles.line} ${styles.save}`}>
                      <span>Code {coupon.code}</span>
                      <b>−{inr(price.couponAmt)}</b>
                    </li>
                  )}
                  <li className={styles.line}>
                    <span>Delivery</span>
                    <b>Free</b>
                  </li>
                </ul>

                <div className={styles.total}>
                  <span className={styles.totalLabel}>Total</span>
                  <span className={styles.totalValue}>{inr(price.total)}</span>
                </div>
                <p className={styles.totalNote}>Inclusive of all taxes</p>

                <div className={styles.payDesktop}>
                  {alert && (
                    <p className={styles.alert} role="alert">
                      {alert}
                    </p>
                  )}
                  {payButton}
                </div>

                <ul className={styles.trust}>
                  <li>
                    <Lock />
                    Secured by Razorpay · UPI, cards, netbanking
                  </li>
                  <li>
                    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path
                        d="M1.75 4.5h7.5v6.75h-7.5zM9.25 7h3l1.75 2v2.25h-4.75"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinejoin="round"
                      />
                      <circle cx="4.5" cy="12" r="1.25" fill="currentColor" />
                      <circle cx="11.5" cy="12" r="1.25" fill="currentColor" />
                    </svg>
                    Free shipping across India
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* Phones and tablets: the pay button stays in reach */}
      <div className={styles.payBar}>
        <div className={styles.payBarInner}>
          {alert && (
            <p className={`${styles.alert} ${styles.alertLight}`} role="alert">
              {alert}
            </p>
          )}
          {payButton}
        </div>
      </div>

      {phase === 'confirming' && (
        <div className={styles.overlay} role="status" aria-live="polite">
          <span className={styles.spinner} aria-hidden="true" />
          <p>
            Confirming your payment…
            <small>Please do not close or refresh this page.</small>
          </p>
        </div>
      )}
    </>
  );
}
