'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { siteConfig } from '@/config/site';
import { Tm } from '@/components/ui/Tm';
import Button from '@/components/ui/Button';
import CheckoutHeader from './CheckoutHeader';
import styles from './ThankYouClient.module.css';

interface PublicOrder {
  publicId: string;
  status: 'created' | 'paid' | 'failed';
  firstName: string;
  hasEmail: boolean;
  qty: number;
  amount: number;
  paymentId: string | null;
}

type Load = 'loading' | 'ready' | 'missing';

/** Confirmation can take a moment after the redirect, so we re-check for about 25 seconds. */
const MAX_CHECKS = 10;
const CHECK_EVERY_MS = 2500;

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;
/** Same short reference the confirmation email uses. */
const orderRef = (publicId: string) => publicId.slice(0, 8).toUpperCase();

export default function ThankYouClient() {
  const id = useSearchParams().get('order');
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [load, setLoad] = useState<Load>('loading');
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let checks = 0;

    const check = async () => {
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(id)}`, { cache: 'no-store' });
        if (cancelled) return;
        if (!res.ok) {
          setLoad('missing');
          return;
        }
        const data = (await res.json()) as { order: PublicOrder };
        if (cancelled) return;
        setOrder(data.order);
        setLoad('ready');
        if (data.order.status !== 'paid') {
          checks += 1;
          if (checks < MAX_CHECKS) timer = setTimeout(check, CHECK_EVERY_MS);
          else setGaveUp(true);
        }
      } catch {
        if (!cancelled) setLoad('missing');
      }
    };
    void check();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [id]);

  const state: Load = id ? load : 'missing';
  const paid = order?.status === 'paid';
  const failed = order?.status === 'failed';
  const pending = order?.status === 'created';

  let label = 'Order';
  let title: React.ReactNode = 'One moment…';
  let sub: React.ReactNode = 'Confirming your order…';
  if (state === 'missing') {
    label = 'Order not found';
    title = (
      <>
        We couldn&apos;t find <span>that order.</span>
      </>
    );
    sub =
      'If you just paid, please don’t worry. A confirmation email will reach you shortly. If it doesn’t, message us and we’ll sort it out.';
  } else if (state === 'ready' && order) {
    if (paid) {
      label = 'Order confirmed';
      title = (
        <>
          Thank you, <span>{order.firstName}.</span>
        </>
      );
      sub = (
        <>
          Your breathEN
          <Tm /> {order.qty > 1 ? 'canisters are' : 'canister is'} being prepared.{' '}
          {order.hasEmail ? 'A confirmation email is on its way to you.' : 'We’ll keep you updated by phone.'}
        </>
      );
    } else if (failed) {
      label = 'Payment not completed';
      title = (
        <>
          That didn&apos;t <span>go through.</span>
        </>
      );
      sub = 'Your payment was not completed and you have not been charged. You can try again whenever you are ready.';
    } else {
      label = 'Payment pending';
      title = (
        <>
          Confirming your <span>payment.</span>
        </>
      );
      sub = gaveUp
        ? 'This is taking longer than usual. If your payment went through, your order is safe and a confirmation email will arrive. Quote your order reference if you contact us.'
        : 'We’re waiting for your bank to confirm the payment. This page updates by itself, so there’s no need to refresh.';
    }
  }

  return (
    <>
      <CheckoutHeader />
      <main className={styles.main}>
        <div className={styles.wrap}>
          <div className={styles.status} data-state={paid ? 'paid' : failed ? 'failed' : 'wait'} aria-hidden="true">
            {paid ? (
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M5 12.5l4.5 4.5L19 7.5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : failed || state === 'missing' ? (
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M7 7l10 10M17 7L7 17" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            ) : (
              <span className={styles.spinner} />
            )}
          </div>

          <div aria-live="polite">
            <span className={styles.label}>{label}</span>
            <h1 className={styles.title}>{title}</h1>
            <p className={styles.sub}>{sub}</p>
          </div>

          {state === 'ready' && order && (
            <>
              <section className={styles.card} aria-labelledby="ty-details">
                <h2 id="ty-details" className={styles.cardTitle}>
                  Order details
                </h2>
                <dl className={styles.rows}>
                  <div>
                    <dt>Order reference</dt>
                    <dd>{orderRef(order.publicId)}</dd>
                  </div>
                  <div>
                    <dt>Quantity</dt>
                    <dd>
                      {order.qty} can{order.qty > 1 ? 's' : ''}
                    </dd>
                  </div>
                  <div>
                    <dt>Shipping</dt>
                    <dd>Free</dd>
                  </div>
                  <div className={styles.totalRow}>
                    <dt>{paid ? 'Amount paid' : 'Amount'}</dt>
                    <dd>{inr(order.amount)}</dd>
                  </div>
                </dl>
                {order.paymentId && <p className={styles.pid}>Payment ID: {order.paymentId}</p>}
              </section>

              {paid && (
                <section className={styles.card} aria-labelledby="ty-next">
                  <h2 id="ty-next" className={styles.cardTitle}>
                    What happens next
                  </h2>
                  <ol className={styles.steps}>
                    <li>
                      <span className={styles.stepNum} aria-hidden="true">
                        1
                      </span>
                      <p>
                        <strong>{order.hasEmail ? 'Check your inbox.' : 'Keep your phone handy.'}</strong>{' '}
                        {order.hasEmail
                          ? 'Your confirmation email has the order reference and delivery address. If you can’t see it, look in spam.'
                          : 'We’ll call or message you on the number you gave about this order.'}
                      </p>
                    </li>
                    <li>
                      <span className={styles.stepNum} aria-hidden="true">
                        2
                      </span>
                      <p>
                        <strong>We pack and dispatch.</strong> Delivery timelines are in our{' '}
                        <Link href="/shipping-policy">Shipping Policy</Link>.
                      </p>
                    </li>
                    <li>
                      <span className={styles.stepNum} aria-hidden="true">
                        3
                      </span>
                      <p>
                        <strong>Need help?</strong> WhatsApp us any time. Just mention your order reference.
                      </p>
                    </li>
                  </ol>
                </section>
              )}
            </>
          )}

          <div className={styles.actions}>
            {(failed || (pending && gaveUp) || state === 'missing') && (
              <Button href="/checkout" variant="primary">
                Try again
              </Button>
            )}
            {paid && order && (
              <Button href={`/api/orders/${encodeURIComponent(order.publicId)}/invoice`} variant="dark" download>
                Download invoice (PDF)
              </Button>
            )}
            <Button href="/" variant={failed || state === 'missing' || paid ? 'ghost' : 'dark'}>
              Back to breathEN
              <Tm />
            </Button>
          </div>

          <p className={styles.help}>
            Questions? WhatsApp us on{' '}
            <a href={siteConfig.contact.whatsapp} target="_blank" rel="noopener noreferrer">
              +91 98192 50202
            </a>
          </p>
        </div>
      </main>
    </>
  );
}
