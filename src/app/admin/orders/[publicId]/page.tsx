import Link from 'next/link';
import { couponDiscountLabel } from '@/lib/pricing';
import { notFound } from 'next/navigation';
import PageHead from '@/components/admin/PageHead';
import FulfilmentForm from '@/components/admin/FulfilmentForm';
import { orderPublicIdSchema } from '@/lib/validation/admin';
import { requireAdminPage } from '@/server/services/admin-auth';
import { getAdminOrder } from '@/server/services/admin-orders';
import { orderRef } from '@/server/emails/templates';
import { BADGE, badgeTone } from '@/components/ui/Badge';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const when = (d?: Date) =>
  d ? d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'medium' }) : '—';

export default async function AdminOrderPage({ params }: { params: Promise<{ publicId: string }> }) {
  await requireAdminPage();
  const { publicId } = await params;
  if (!orderPublicIdSchema.safeParse(publicId).success) notFound();
  const o = await getAdminOrder(publicId);
  if (!o) notFound();

  const f = o.fulfilment?.status ?? 'new';
  const p = o.pricing;

  return (
    <main className="mx-auto max-w-[1240px] px-[clamp(20px,4vw,48px)] pb-[104px] pt-[clamp(32px,4.5vw,64px)]">
      <Link
        href="/admin/orders"
        className="mb-[22px] inline-block text-small text-ink-3 no-underline transition-colors duration-300 hover:text-ink"
      >
        ← All orders
      </Link>
      <PageHead
        eyebrow="Order"
        title={orderRef(o)}
        lede={
          <>
            <span className={`${BADGE} ${badgeTone(o.status)}`}>{o.status}</span>{' '}
            <span className={`${BADGE} ${badgeTone(f)}`}>{f}</span>
          </>
        }
      />

      <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(300px,1fr))]">
        <section className="mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]">
          <h2 className="mb-5 mt-0 text-h3 font-medium tracking-[-0.025em] text-ink">Customer</h2>
          <dl className="m-0 grid grid-cols-[150px_1fr] gap-x-4 gap-y-3 text-body [&_dt]:font-normal [&_dt]:text-ink-3 [&_dd]:m-0 [&_dd]:break-words">
            <dt>Name</dt>
            <dd>{o.customer.name}</dd>
            <dt>Phone</dt>
            <dd>
              <a href={`tel:${o.customer.phone}`}>{o.customer.phone}</a>
            </dd>
            <dt>Email</dt>
            <dd>{o.customer.email ? <a href={`mailto:${o.customer.email}`}>{o.customer.email}</a> : '—'}</dd>
            <dt>Address</dt>
            <dd>
              {o.customer.address}
              <br />
              {o.customer.city}, {o.customer.state} — {o.customer.pin}
            </dd>
          </dl>
        </section>

        <section className="mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]">
          <h2 className="mb-5 mt-0 text-h3 font-medium tracking-[-0.025em] text-ink">Payment</h2>
          <dl className="m-0 grid grid-cols-[150px_1fr] gap-x-4 gap-y-3 text-body [&_dt]:font-normal [&_dt]:text-ink-3 [&_dd]:m-0 [&_dd]:break-words">
            <dt>Quantity</dt>
            <dd>{o.qty}</dd>
            <dt>Subtotal</dt>
            <dd>{inr(p.base)}</dd>
            <dt>Pack price</dt>
            <dd>{inr(p.packPrice ?? p.base)}</dd>
            <dt>Pack saving vs single cans</dt>
            <dd>{p.bulkAmt ? `${p.bulkAmt < 0 ? '+' : '−'}${inr(Math.abs(p.bulkAmt))}` : '—'}</dd>
            <dt>Coupon</dt>
            <dd>
              {p.couponCode
                ? `${p.couponCode}: −${inr(p.couponAmt)} (${couponDiscountLabel(p.couponPct, p.couponFlat ?? 0)})`
                : '—'}
            </dd>
            <dt>Total</dt>
            <dd>
              <strong>{inr(p.total)}</strong>
            </dd>
            <dt>Method</dt>
            <dd>{o.payment?.label ?? '—'}</dd>
            <dt>Razorpay order</dt>
            <dd>{o.razorpay.orderId}</dd>
            <dt>Payment ID</dt>
            <dd>{o.razorpay.paymentId ?? '—'}</dd>
            <dt>Invoice</dt>
            <dd>{o.invoice?.number ?? (o.status === 'paid' ? 'Issued on first download' : '—')}</dd>
          </dl>
          {o.status === 'paid' && (
            <p style={{ marginTop: 20 }}>
              <a
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-(--radius-pill) border px-6 py-[0.85rem] font-sans text-[0.92rem] font-medium leading-none no-underline transition-[background-color,transform,border-color] duration-300 ease-[var(--ease-out)] hover:-translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 border-line-strong bg-transparent text-ink hover:border-ink hover:bg-white"
                href={`/api/orders/${o.publicId}/invoice`}
                download
              >
                Download invoice (PDF)
              </a>
            </p>
          )}
        </section>

        <section className="mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]">
          <h2 className="mb-5 mt-0 text-h3 font-medium tracking-[-0.025em] text-ink">Source</h2>
          <dl className="m-0 grid grid-cols-[150px_1fr] gap-x-4 gap-y-3 text-body [&_dt]:font-normal [&_dt]:text-ink-3 [&_dd]:m-0 [&_dd]:break-words">
            <dt>Creator</dt>
            <dd>
              {o.attribution?.creatorSlug ? (
                <Link href={`/admin/creators/${o.attribution.creatorSlug}`}>{o.attribution.creatorSlug}</Link>
              ) : (
                '—'
              )}
            </dd>
            <dt>Shared on</dt>
            <dd>{o.attribution?.utmSource ?? '—'}</dd>
            <dt>Type of link</dt>
            <dd>{o.attribution?.utmMedium ?? '—'}</dd>
            <dt>Campaign</dt>
            <dd>{o.attribution?.utmCampaign ?? '—'}</dd>
          </dl>
        </section>

        <section className="mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]">
          <h2 className="mb-5 mt-0 text-h3 font-medium tracking-[-0.025em] text-ink">Fulfilment</h2>
          <FulfilmentForm publicId={o.publicId} status={f} note={o.fulfilment?.note ?? ''} />
          <p className="text-caption text-ink-3" style={{ marginTop: 12 }}>
            Last updated: {when(o.fulfilment?.updatedAt)}
          </p>
        </section>

        <section className="mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]">
          <h2 className="mb-5 mt-0 text-h3 font-medium tracking-[-0.025em] text-ink">Timeline</h2>
          <dl className="m-0 grid grid-cols-[150px_1fr] gap-x-4 gap-y-3 text-body [&_dt]:font-normal [&_dt]:text-ink-3 [&_dd]:m-0 [&_dd]:break-words">
            <dt>Created</dt>
            <dd>{when(o.createdAt)}</dd>
            <dt>Paid</dt>
            <dd>{when(o.paidAt)}</dd>
            <dt>Confirmation email</dt>
            <dd>
              {o.emails?.confirmationAt
                ? `Sent ${when(o.emails.confirmationAt)}`
                : o.customer.email
                  ? 'Not sent'
                  : 'No email given'}
            </dd>
            <dt>Founder alert</dt>
            <dd>{o.emails?.alertAt ? `Sent ${when(o.emails.alertAt)}` : 'Not sent'}</dd>
          </dl>
        </section>
      </div>
    </main>
  );
}
