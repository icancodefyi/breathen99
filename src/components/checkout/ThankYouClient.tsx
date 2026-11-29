'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { siteConfig } from '@/config/site';
import { Tm } from '@/components/ui/Tm';
import Button from '@/components/ui/Button';
import { Card } from '@/components/ui/Surface';
import { Caption, Display, Eyebrow, H3 } from '@/components/ui/Type';
import CheckoutHeader from './CheckoutHeader';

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
      <main className="pb-[clamp(64px,9vw,120px)] pt-[clamp(40px,7vw,88px)]">
        <div className="mx-auto max-w-[640px] px-(--gutter) text-center">
          <div
            className={`mx-auto mb-7 grid h-[76px] w-[76px] place-items-center rounded-full text-white ${paid ? 'bg-success' : failed || state === 'missing' ? 'bg-red' : 'bg-ink'} [&_svg]:h-[34px] [&_svg]:w-[34px]`}
            aria-hidden="true"
          >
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
              <span className="h-[30px] w-[30px] animate-spin rounded-full border-[2.5px] border-white/30 border-t-white" />
            )}
          </div>

          <div aria-live="polite">
            <Eyebrow>{label}</Eyebrow>
            <Display>{title}</Display>
            <p className="mx-auto mb-0 mt-5 max-w-[34em] text-body-lg text-ink-2">{sub}</p>
          </div>

          {state === 'ready' && order && (
            <>
              <Card className="mt-7 text-left">
                <H3 id="ty-details" className="mb-[18px]">
                  Order details
                </H3>
                <dl className="m-0 [&>div]:flex [&>div]:justify-between [&>div]:gap-4 [&>div]:border-b [&>div]:border-line [&>div]:py-3 [&>div]:text-body [&>div:first-child]:pt-0 [&_dt]:text-ink-2 [&_dd]:m-0 [&_dd]:text-right [&_dd]:font-medium">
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
                  <div className="border-b-0 pb-0 text-h4">
                    <dt>{paid ? 'Amount paid' : 'Amount'}</dt>
                    <dd>{inr(order.amount)}</dd>
                  </div>
                </dl>
                {order.paymentId && <Caption className="mt-4 break-all">Payment ID: {order.paymentId}</Caption>}
              </Card>

              {paid && (
                <Card className="mt-7 text-left">
                  <H3 id="ty-next" className="mb-[18px]">
                    What happens next
                  </H3>
                  <ol className="m-0 flex list-none flex-col gap-[18px] p-0 [&_li]:flex [&_li]:gap-3.5 [&_p]:m-0 [&_p]:text-body [&_p]:leading-[1.55] [&_p]:text-ink-2 [&_strong]:font-medium [&_strong]:text-ink [&_a]:text-ink [&_a]:underline-offset-[3px]">
                    <li>
                      <span
                        className="mt-px grid h-7 w-7 flex-none place-items-center rounded-full bg-ink text-caption font-medium text-white"
                        aria-hidden="true"
                      >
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
                      <span
                        className="mt-px grid h-7 w-7 flex-none place-items-center rounded-full bg-ink text-caption font-medium text-white"
                        aria-hidden="true"
                      >
                        2
                      </span>
                      <p>
                        <strong>We pack and dispatch.</strong> Delivery timelines are in our{' '}
                        <Link href="/shipping-policy">Shipping Policy</Link>.
                      </p>
                    </li>
                    <li>
                      <span
                        className="mt-px grid h-7 w-7 flex-none place-items-center rounded-full bg-ink text-caption font-medium text-white"
                        aria-hidden="true"
                      >
                        3
                      </span>
                      <p>
                        <strong>Need help?</strong> WhatsApp us any time. Just mention your order reference.
                      </p>
                    </li>
                  </ol>
                </Card>
              )}
            </>
          )}

          <div className="mt-9 flex flex-wrap justify-center gap-3">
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

          <Caption className="mt-7 text-small [&_a]:text-ink [&_a]:underline-offset-[3px]">
            Questions? WhatsApp us on{' '}
            <a href={siteConfig.contact.whatsapp} target="_blank" rel="noopener noreferrer">
              +91 98192 50202
            </a>
          </Caption>
        </div>
      </main>
    </>
  );
}
