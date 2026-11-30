'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Script from 'next/script';
import { useRouter } from 'next/navigation';
import { siteConfig } from '@/config/site';
import { INDIAN_STATES } from '@/config/states';
import { calcPrices, type PriceTable } from '@/lib/pricing';
import { couponPackLabel } from '@/lib/coupon-pack';
import { couponUsableOn, fixedPriceFor, offerFor, type FixedPrice, type PackOffer } from '@/lib/coupon-offer';
import { businessSchema, customerSchema } from '@/lib/validation/order';
import Field, { CONTROL } from '@/components/ui/Field';
import { Tm } from '@/components/ui/Tm';
import CheckoutHeader from './CheckoutHeader';

const RAZORPAY_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

interface StorefrontPack {
  qty: number;
  /** False when the admin has marked this pack out of stock. */
  inStock?: boolean;
  /** The MRP: the reference price every discount is worked out from. */
  mrp: number;
  /** The standard discount off the MRP, in percent. */
  discountPct: number;
  /** The standard price: the MRP less the standard discount. */
  price: number;
  label: string;
  image: string;
}
interface Storefront {
  packs: StorefrontPack[];
}

/** Until the live prices arrive, show the built-in defaults; the server re-prices every order anyway. */
const FALLBACK: Storefront = {
  packs: [
    { qty: 1, mrp: 900, discountPct: 25, price: 675, label: '1 can', image: '/assets/brand/packs/pack-1.jpg' },
    { qty: 2, mrp: 1800, discountPct: 30, price: 1260, label: 'Pack of 2', image: '/assets/brand/packs/pack-2.jpg' },
    { qty: 6, mrp: 5400, discountPct: 40, price: 3240, label: 'Pack of 6', image: '/assets/brand/packs/pack-6.jpg' },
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

export type LinkCoupon = {
  code: string;
  kind?: 'percent' | 'flat' | 'fixed';
  pct: number;
  flat?: number;
  fixed?: FixedPrice[];
  packOffers?: PackOffer[];
  packQty?: number | null;
};

/** A percentage coupon has pct set; a flat coupon has flat set (rupees off). */
type AppliedCoupon = {
  code: string;
  kind: 'percent' | 'flat' | 'fixed';
  pct: number;
  flat: number;
  fixed: FixedPrice[];
  packOffers: PackOffer[];
  packQty: number | null;
};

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
  // Business orders: company and billing details; "same address" reuses them for delivery.
  const [isBusiness, setIsBusiness] = useState(false);
  const [shipSame, setShipSame] = useState(true);
  const [biz, setBiz] = useState({ companyName: '', gstin: '', address: '', city: '', state: '', pin: '' });
  const skipShipping = isBusiness && shipSame;
  const bizPayload = () => ({
    companyName: biz.companyName.trim(),
    gstin: biz.gstin.trim(),
    billing: { address: biz.address.trim(), city: biz.city.trim(), state: biz.state, pin: biz.pin.trim() },
  });

  // A creator link arrives with ?coupon=CODE; the server checks it and passes the result in here.
  const fromLink = Boolean(initialCouponInput);
  const [couponInput, setCouponInput] = useState(initialCouponInput ?? '');
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(
    initialCoupon
      ? {
          code: initialCoupon.code,
          kind: initialCoupon.kind ?? 'percent',
          pct: initialCoupon.pct,
          flat: initialCoupon.flat ?? 0,
          fixed: initialCoupon.fixed ?? [],
          packOffers: initialCoupon.packOffers ?? [],
          packQty: initialCoupon.packQty ?? null,
        }
      : null,
  );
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
          // If the buyer's pack is sold out, move them to the first pack that is in stock.
          const first = data.packs.find((p) => p.inStock !== false);
          setQty((q) => (data.packs.find((p) => p.qty === q)?.inStock === false && first ? first.qty : q));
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
    packs: store.packs.map((p) => ({ qty: p.qty, mrp: p.mrp, discountPct: p.discountPct })),
  };
  const currentPack = store.packs.find((p) => p.qty === qty) ?? store.packs[0];

  // Re-use the same server order while nothing has changed, so retrying after closing the
  // payment window does not leave a pile of half-created orders behind.
  const orderRef = useRef<{ key: string; order: CreatedOrder } | null>(null);

  // A code limited to one pack only discounts that pack. Switching packs keeps the code but pauses it.
  // A per-can coupon gives each pack its own offer: a percentage, or a rupee amount off the MRP.
  const pctOf = (c: AppliedCoupon, packQty: number) => {
    const o = offerFor(c.packOffers, packQty);
    return o ? (o.type === 'percent' ? o.value : 0) : c.pct;
  };
  const flatOf = (c: AppliedCoupon, packQty: number) => {
    const o = offerFor(c.packOffers, packQty);
    return o ? (o.type === 'flat' ? o.value : 0) : c.flat;
  };
  const couponFor = (c: AppliedCoupon | null, packQty: number) => {
    const usable = Boolean(
      c &&
      couponUsableOn(
        { discountType: c.kind, fixedPrices: c.fixed, packOffers: c.packOffers, packQty: c.packQty },
        packQty,
      ),
    );
    return {
      usable,
      // A per-can coupon has its own percentage for each pack; otherwise the one percentage applies.
      pct: usable && c ? pctOf(c, packQty) : 0,
      flat: usable && c ? flatOf(c, packQty) : 0,
      fixed: usable && c ? fixedPriceFor(c.fixed, packQty) : null,
    };
  };
  // A code limited to one pack only discounts that pack. Switching packs keeps the code but pauses it.
  const couponUsable = couponFor(coupon, qty).usable;
  const offerNow = couponFor(coupon, qty);
  const price = calcPrices(table, qty, offerNow.pct, offerNow.flat, offerNow.fixed);
  // What a pack costs with the offer code, for the pack cards. Null when the code does not apply to that pack.
  const offerTotal = (packQty: number) => {
    const o = couponFor(coupon, packQty);
    return o.usable ? calcPrices(table, packQty, o.pct, o.flat, o.fixed).total : null;
  };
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
      if (skipShipping && (n === 'address' || n === 'city' || n === 'pin' || n === 'state')) continue;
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
      const data = await api<{
        valid: boolean;
        discountType?: 'percent' | 'flat' | 'fixed';
        discountPct?: number;
        discountRupees?: number;
        fixedPrices?: FixedPrice[];
        packOffers?: PackOffer[];
        packQty?: number | null;
        message?: string;
      }>('/api/coupons/validate', { code });
      const kind = data.discountType ?? 'percent';
      const ok =
        kind === 'fixed'
          ? Boolean(data.fixedPrices?.length)
          : kind === 'flat'
            ? Boolean(data.discountRupees)
            : Boolean(data.discountPct || data.packOffers?.length);
      if (data.valid && ok) {
        setCoupon({
          code,
          kind,
          pct: kind === 'percent' ? (data.discountPct ?? 0) : 0,
          flat: kind === 'flat' ? (data.discountRupees ?? 0) : 0,
          fixed: kind === 'fixed' ? (data.fixedPrices ?? []) : [],
          packOffers: kind === 'percent' ? (data.packOffers ?? []) : [],
          packQty: kind === 'fixed' ? null : (data.packQty ?? null),
        });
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
    if (isBusiness) {
      const checked = businessSchema.safeParse(bizPayload());
      if (!checked.success) {
        setPayError(checked.error.issues[0]?.message ?? 'Please check the company details.');
        return;
      }
    }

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
      const customerData = skipShipping
        ? { ...form, address: biz.address.trim(), city: biz.city.trim(), state: biz.state, pin: biz.pin.trim() }
        : form;
      const payload = {
        customer: customerData,
        qty,
        couponCode: couponUsable && coupon ? coupon.code : undefined,
        ...(isBusiness ? { business: bizPayload() } : {}),
      };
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
    <button
      type="submit"
      form="checkout-form"
      className="flex min-h-[58px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-(--radius-pill) border-0 bg-red px-6 font-sans text-[1.02rem] font-medium text-white transition-[background-color,transform] duration-300 ease-[var(--ease-out)] enabled:hover:-translate-y-px enabled:hover:bg-red-deep disabled:cursor-wait disabled:opacity-75 [&_svg]:h-4 [&_svg]:w-4"
      disabled={busy || currentPack.inStock === false}
      aria-busy={busy}
    >
      {payLabel ? (
        <>
          <span
            className="h-[18px] w-[18px] animate-spin rounded-full border-2 border-white/35 border-t-white"
            aria-hidden="true"
          />
          {payLabel}
        </>
      ) : (
        <>
          <Lock />
          Pay now
        </>
      )}
    </button>
  );

  const alert = payError || (scriptFailed ? 'The secure payment window could not be loaded. Please refresh.' : '');

  return (
    <>
      <Script src={RAZORPAY_SRC} strategy="afterInteractive" onError={() => setScriptFailed(true)} />

      <CheckoutHeader />

      <main className="pt-[clamp(32px,5vw,64px)] pb-[clamp(128px,12vw,160px)]">
        <div className="mx-auto max-w-[1160px] px-(--gutter)">
          <div className="mb-[clamp(28px,4vw,48px)]">
            <span className="mb-4 block text-eyebrow font-medium uppercase text-ink-3">Checkout</span>
            <h1 className="m-0 text-display font-medium text-ink">
              Complete your <span className="text-ink-3">order.</span>
            </h1>
          </div>

          <div className="grid grid-cols-1 items-start gap-[clamp(24px,4vw,56px)] min-[901px]:grid-cols-[minmax(0,1fr)_minmax(340px,420px)]">
            <form
              id="checkout-form"
              className="flex min-w-0 flex-col gap-4"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void handlePay();
              }}
            >
              {/* 1 — Order */}
              <section
                className="rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]"
                aria-labelledby="s-order"
              >
                <div className="mb-6 flex items-center gap-3.5">
                  <span
                    className="grid h-8 w-8 flex-none place-items-center rounded-full bg-ink text-caption font-medium text-white"
                    aria-hidden="true"
                  >
                    1
                  </span>
                  <h2 id="s-order" className="m-0 text-h3 font-medium tracking-[-0.025em] text-ink">
                    Your order
                  </h2>
                </div>
                <fieldset className="m-0 grid min-w-0 grid-cols-3 items-stretch gap-3 border-0 p-0 max-[560px]:grid-cols-1 max-[560px]:gap-2.5 [&>legend]:col-span-full">
                  <legend className="mb-3.5 p-0 text-caption font-medium text-ink">Choose your pack</legend>
                  {store.packs.map((p) => {
                    const selected = qty === p.qty;
                    const offer = offerTotal(p.qty);
                    const soldOut = p.inStock === false;
                    return (
                      <label
                        key={p.qty}
                        className={`relative flex flex-col items-center gap-1 rounded-[20px] border border-line-strong bg-white px-3 pb-[18px] pt-3.5 text-center max-[560px]:flex-row max-[560px]:gap-3 max-[560px]:px-3.5 max-[560px]:py-3 max-[560px]:text-left transition-[border-color,box-shadow] duration-200 ease-[var(--ease-out)] focus-within:outline-2 focus-within:outline-offset-[3px] focus-within:outline-ink ${soldOut ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-[rgba(11,11,12,0.4)]'} ${selected && !soldOut ? 'border-ink shadow-[0_0_0_1px_var(--c-ink)]' : ''}`}
                      >
                        <input
                          type="radio"
                          name="pack"
                          value={p.qty}
                          checked={selected}
                          onChange={() => setQty(p.qty)}
                          disabled={soldOut}
                          className="pointer-events-none absolute h-px w-px opacity-0"
                        />
                        <span className="mb-1.5 block aspect-square w-full flex-none overflow-hidden rounded-[14px] bg-surface max-[560px]:mb-0 max-[560px]:w-[72px] max-[360px]:w-14 [&_img]:h-full [&_img]:w-full [&_img]:object-cover">
                          <Image src={p.image} alt="" width={400} height={400} sizes="(max-width: 560px) 45vw, 180px" />
                        </span>
                        <span className="text-[0.95rem] font-medium tracking-[-0.01em] max-[560px]:min-w-0 max-[560px]:flex-1 max-[560px]:whitespace-nowrap max-[560px]:pr-1 max-[560px]:text-[1.02rem] max-[360px]:text-[0.95rem]">
                          {p.label}
                        </span>
                        {soldOut ? (
                          <span className="mt-3 inline-block whitespace-nowrap rounded-(--radius-pill) bg-surface px-3 py-[6px] text-[0.78rem] font-medium leading-[1.2] text-ink-3">
                            Out of stock
                          </span>
                        ) : (
                          <span className="mt-1.5 flex w-full flex-col items-center gap-0.5 max-[560px]:mt-0 max-[560px]:w-auto max-[560px]:shrink-0 max-[560px]:items-end max-[560px]:text-right">
                            <span className="block whitespace-nowrap text-caption text-ink-3">MRP {inr(p.mrp)}</span>
                            {/* With the offer code, the price shows the code's effect right here */}
                            <span className="text-[1.15rem] font-medium tracking-[-0.02em]">
                              {inr(offer ?? p.price)}
                            </span>
                            <span className="mt-1.5 inline-block whitespace-nowrap rounded-(--radius-pill) bg-success-bg px-2.5 py-[5px] text-[0.74rem] font-medium leading-[1.2] text-success">
                              Save {inr(p.mrp - (offer ?? p.price))}
                            </span>
                          </span>
                        )}
                      </label>
                    );
                  })}
                </fieldset>
                <p className="mb-0 mt-3.5 text-caption text-ink-3">Delivery is free on every pack.</p>

                {/* Offer code: sits with the pack choice so the price shown right below it reflects the code */}
                <div className="mt-7 border-t border-line pt-7" aria-labelledby="s-coupon">
                  <p id="s-coupon" className="mb-3.5 mt-0 text-caption font-medium text-ink">
                    Have an offer code?
                  </p>
                  {coupon ? (
                    <>
                      <div
                        className={`inline-flex max-w-full items-center gap-2.5 rounded-(--radius-pill) border py-2.5 pl-4 pr-2.5 text-small ${couponUsable ? 'border-success-line bg-success-bg text-success' : 'border-line-strong bg-white text-ink-2'}`}
                      >
                        <span>
                          <strong>{coupon.code}</strong>{' '}
                          {couponUsable
                            ? `· Save ${inr(price.mrpTotal - price.total)} applied`
                            : `· only for ${couponPackLabel(coupon.packQty)}`}
                        </span>
                        <button
                          type="button"
                          onClick={removeCoupon}
                          className={`cursor-pointer rounded-(--radius-pill) border bg-white px-3 py-1.5 font-sans text-caption ${couponUsable ? 'border-success-line text-success' : 'border-line-strong text-ink'}`}
                        >
                          Remove
                        </button>
                      </div>
                      {!couponUsable && (
                        <p className="mb-0 mt-3 text-caption text-ink-3">
                          This code works only on the {couponPackLabel(coupon.packQty)}. Choose it above to use the
                          discount.
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex gap-2.5 max-[560px]:flex-col">
                        <input
                          type="text"
                          className={`${CONTROL} min-w-0 flex-1 uppercase`}
                          aria-label="Offer code"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          placeholder="Enter your code"
                          maxLength={30}
                          autoComplete="off"
                          autoCapitalize="characters"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault(); // do not submit the order form
                              void applyCoupon();
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="flex-none cursor-pointer rounded-(--radius-pill) border-0 bg-ink px-6 font-sans font-medium text-white transition-colors duration-200 hover:bg-ink-hover disabled:cursor-wait disabled:opacity-60 max-[560px]:min-h-[52px]"
                          onClick={applyCoupon}
                          disabled={couponChecking}
                        >
                          {couponChecking ? 'Checking…' : 'Apply'}
                        </button>
                      </div>
                      <p className="mb-0 mt-2.5 text-caption text-red-deep" role="status" aria-live="polite">
                        {couponMsg}
                      </p>
                    </>
                  )}
                </div>
              </section>

              {/* 2 — Contact */}
              <section
                className="rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]"
                aria-labelledby="s-contact"
              >
                <div className="mb-6 flex items-center gap-3.5">
                  <span
                    className="grid h-8 w-8 flex-none place-items-center rounded-full bg-ink text-caption font-medium text-white"
                    aria-hidden="true"
                  >
                    2
                  </span>
                  <h2 id="s-contact" className="m-0 text-h3 font-medium tracking-[-0.025em] text-ink">
                    Contact details
                  </h2>
                </div>
                <div className="flex flex-col gap-5">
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
                  <div className="grid grid-cols-2 gap-5 max-[560px]:grid-cols-1">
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

              {/* Business option: company and billing details */}
              <section
                className="rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]"
                aria-labelledby="s-business"
              >
                <label className="flex cursor-pointer items-center gap-3 text-body text-ink">
                  <input
                    type="checkbox"
                    className="h-5 w-5 accent-ink"
                    checked={isBusiness}
                    onChange={(e) => setIsBusiness(e.target.checked)}
                  />
                  <span id="s-business" className="font-medium">
                    I&apos;m buying for a business
                  </span>
                </label>
                {isBusiness && (
                  <div className="mt-6 flex flex-col gap-5">
                    <Field id="b-company" label="Company name" required>
                      {(p) => (
                        <input
                          {...p}
                          type="text"
                          value={biz.companyName}
                          onChange={(e) => setBiz({ ...biz, companyName: e.target.value })}
                          placeholder="Company Pvt Ltd"
                          maxLength={120}
                        />
                      )}
                    </Field>
                    <Field
                      id="b-gstin"
                      label="GSTIN (optional)"
                      hint="15 characters, from the company's GST certificate."
                    >
                      {(p) => (
                        <input
                          {...p}
                          type="text"
                          value={biz.gstin}
                          onChange={(e) => setBiz({ ...biz, gstin: e.target.value.toUpperCase() })}
                          placeholder="27AAAAA0000A1Z5"
                          maxLength={15}
                        />
                      )}
                    </Field>
                    <Field id="b-address" label="Billing address" required>
                      {(p) => (
                        <textarea
                          {...p}
                          rows={3}
                          value={biz.address}
                          onChange={(e) => setBiz({ ...biz, address: e.target.value })}
                          placeholder="Office / building, street, area"
                        />
                      )}
                    </Field>
                    <div className="grid grid-cols-2 gap-5 max-[560px]:grid-cols-1">
                      <Field id="b-city" label="City" required>
                        {(p) => (
                          <input
                            {...p}
                            type="text"
                            value={biz.city}
                            onChange={(e) => setBiz({ ...biz, city: e.target.value })}
                          />
                        )}
                      </Field>
                      <Field id="b-pin" label="PIN code" required>
                        {(p) => (
                          <input
                            {...p}
                            type="text"
                            inputMode="numeric"
                            value={biz.pin}
                            onChange={(e) => setBiz({ ...biz, pin: e.target.value })}
                            maxLength={6}
                          />
                        )}
                      </Field>
                    </div>
                    <Field id="b-state" label="State" required>
                      {(p) => (
                        <select {...p} value={biz.state} onChange={(e) => setBiz({ ...biz, state: e.target.value })}>
                          <option value="">Select a state</option>
                          {INDIAN_STATES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      )}
                    </Field>
                    <label className="flex cursor-pointer items-center gap-3 text-body text-ink">
                      <input
                        type="checkbox"
                        className="h-5 w-5 accent-ink"
                        checked={shipSame}
                        onChange={(e) => setShipSame(e.target.checked)}
                      />
                      Deliver to this same address
                    </label>
                  </div>
                )}
              </section>

              {/* 3 — Delivery */}
              {!skipShipping && (
                <section
                  className="rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]"
                  aria-labelledby="s-delivery"
                >
                  <div className="mb-6 flex items-center gap-3.5">
                    <span
                      className="grid h-8 w-8 flex-none place-items-center rounded-full bg-ink text-caption font-medium text-white"
                      aria-hidden="true"
                    >
                      3
                    </span>
                    <h2 id="s-delivery" className="m-0 text-h3 font-medium tracking-[-0.025em] text-ink">
                      Delivery address
                    </h2>
                  </div>
                  <div className="flex flex-col gap-5">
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
                    <div className="grid grid-cols-2 gap-5 max-[560px]:grid-cols-1">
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
              )}

              <p className="mx-1 mb-0 mt-2 text-caption leading-[1.6] text-ink-3 [&_a]:text-ink-2 [&_a]:underline-offset-[3px]">
                By placing your order you agree to our <Link href="/terms">Terms</Link>,{' '}
                <Link href="/privacy-policy">Privacy Policy</Link>, <Link href="/refund-policy">Refund Policy</Link> and{' '}
                <Link href="/shipping-policy">Shipping Policy</Link>.
              </p>
            </form>

            {/* Order summary: always visible on desktop, a tap-to-open bar on phones */}
            <aside className="sticky top-6 max-[900px]:static max-[900px]:order-[-1]" aria-label="Order summary">
              <button
                type="button"
                className="hidden w-full cursor-pointer items-center justify-between gap-3 rounded-[22px] border-0 bg-ink px-[22px] py-[18px] font-sans text-body font-medium text-white max-[900px]:flex aria-expanded:rounded-b-none [&_svg]:h-4 [&_svg]:w-4 [&_svg]:transition-transform [&_svg]:duration-300 aria-expanded:[&_svg]:rotate-180"
                aria-expanded={summaryOpen}
                aria-controls="order-summary"
                onClick={() => setSummaryOpen((o) => !o)}
              >
                <span>
                  {summaryOpen ? 'Hide' : 'Show'} order summary <Chevron />
                </span>
                <span>{inr(price.total)}</span>
              </button>
              <div
                id="order-summary"
                className="rounded-(--radius-card) bg-ink p-[clamp(24px,3vw,32px)] text-white max-[900px]:hidden max-[900px]:rounded-t-none max-[900px]:border-t max-[900px]:border-white/15 max-[900px]:data-[open=true]:block"
                data-open={summaryOpen}
              >
                <h2 className="mb-[22px] mt-0 text-h3 font-medium tracking-[-0.025em] text-white">Order summary</h2>
                <div className="mb-[22px] flex items-center gap-3.5 border-b border-white/15 pb-[22px]">
                  <div className="h-16 w-16 flex-none overflow-hidden rounded-[16px] bg-[linear-gradient(180deg,var(--sky-top),var(--sky-mid))] [&_img]:h-full [&_img]:w-full [&_img]:object-contain [&_img]:scale-[1.35] [&_img]:translate-y-[4%]">
                    <Image src={currentPack.image} alt="" width={160} height={160} />
                  </div>
                  <div>
                    <p className="mb-0.5 mt-0 text-body font-medium">
                      breathEN
                      <Tm /> Oxygen Canister
                    </p>
                    <p className="m-0 text-caption text-white/60">
                      {qty} can{qty > 1 ? 's' : ''} · {inr(price.packPrice)}
                    </p>
                  </div>
                </div>

                <ul className="m-0 flex list-none flex-col gap-3 p-0">
                  <li className="flex justify-between gap-4 text-body text-white/70 [&_b]:font-normal [&_b]:text-white">
                    <span>MRP ({price.label})</span>
                    <b>{inr(price.mrpTotal)}</b>
                  </li>
                  {price.mrpTotal - price.total > 0 && (
                    <li className="flex justify-between gap-4 text-body text-white/70 [&_b]:font-normal [&_b]:text-white [&_b]:text-success-soft">
                      <span>{couponUsable && coupon ? `Discount (${coupon.code})` : 'Discount'}</span>
                      <b>−{inr(price.mrpTotal - price.total)}</b>
                    </li>
                  )}
                  <li className="flex justify-between gap-4 text-body text-white/70 [&_b]:font-normal [&_b]:text-white">
                    <span>Delivery</span>
                    <b>Free</b>
                  </li>
                </ul>

                <div className="mt-[22px] flex items-baseline justify-between gap-4 border-t border-white/15 pt-[22px]">
                  <span className="text-body text-white/80">Total</span>
                  <span className="text-[2.2rem] font-medium leading-none tracking-[-0.04em]">{inr(price.total)}</span>
                </div>
                <p className="mb-0 mt-1.5 text-right text-caption text-white/55">Inclusive of all taxes</p>

                <div className="mt-[22px] max-[900px]:hidden">
                  {alert && (
                    <p
                      className="mb-3.5 mt-0 rounded-[14px] border border-on-dark-alert-line bg-on-dark-alert-bg px-3.5 py-3 text-small leading-[1.45] text-on-dark-alert"
                      role="alert"
                    >
                      {alert}
                    </p>
                  )}
                  {payButton}
                </div>

                <ul className="m-0 mt-[22px] flex list-none flex-col gap-2.5 p-0 text-caption text-white/65 [&_li]:flex [&_li]:items-center [&_li]:gap-2.5 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:flex-none">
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
      <div className="fixed inset-x-0 bottom-0 z-[200] hidden border-t border-line bg-white/94 px-(--gutter) pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 backdrop-blur-[14px] max-[900px]:block">
        <div className="mx-auto max-w-[620px]">
          {alert && (
            <p
              className={`mb-3.5 mt-0 rounded-[14px] border border-on-dark-alert-line bg-on-dark-alert-bg px-3.5 py-3 text-small leading-[1.45] text-on-dark-alert border-danger-line bg-danger-soft text-red-deep`}
              role="alert"
            >
              {alert}
            </p>
          )}
          {payButton}
        </div>
      </div>

      {phase === 'confirming' && (
        <div
          className="fixed inset-0 z-[1000] grid place-content-center justify-items-center gap-[18px] bg-white/94 p-6 text-center backdrop-blur-[6px]"
          role="status"
          aria-live="polite"
        >
          <span
            className="h-[34px] w-[34px] animate-spin rounded-full border-2 border-line-strong border-t-ink"
            aria-hidden="true"
          />
          <p className="m-0 text-[1.1rem] font-medium tracking-[-0.02em]">
            Confirming your payment…
            <small className="mt-1.5 block text-small font-normal text-ink-3">
              Please do not close or refresh this page.
            </small>
          </p>
        </div>
      )}
    </>
  );
}
