import Link from 'next/link';
import { notFound } from 'next/navigation';
import styles from '@/components/admin/admin.module.css';
import PageHead from '@/components/admin/PageHead';
import { CouponEditForm, CouponToggle } from '@/components/admin/CouponAdmin';
import { day, when } from '@/components/admin/format';
import { couponCodeParamSchema } from '@/lib/validation/admin';
import { requireAdminPage } from '@/server/services/admin-auth';
import { getCouponWithStatus } from '@/server/services/coupons';

export const dynamic = 'force-dynamic';

const ist = (d?: Date | null) => (d ? d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) : null);

export default async function AdminCouponPage({ params }: { params: Promise<{ code: string }> }) {
  await requireAdminPage();
  const { code: raw } = await params;
  const code = raw.toUpperCase();
  if (!couponCodeParamSchema.safeParse(code).success) notFound();

  const c = await getCouponWithStatus(code);
  if (!c) notFound();
  const status = c.status;

  return (
    <main className={styles.main}>
      <Link href="/admin/coupons" className={styles.back}>
        ← All coupons
      </Link>
      <PageHead
        eyebrow="Coupon"
        title={c.name || c.code}
        lede={
          <>
            <strong>{c.code}</strong> ·{' '}
            <span
              className={`${styles.badge} ${styles[status === 'Used up' ? 'usedup' : (status.toLowerCase() as 'active')]}`}
            >
              {status}
            </span>{' '}
            · Created {day(c.createdAt)}
          </>
        }
      />

      <div className={styles.split}>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Edit coupon</h2>
          <CouponEditForm
            coupon={{
              code: c.code,
              name: c.name || c.code,
              discountPct: c.discountPct,
              usageLimit: c.usageLimit ?? null,
              expiresOn: ist(c.expiresAt),
              active: c.active,
            }}
          />
          <p className={styles.muted} style={{ marginTop: 8 }}>
            The code cannot be changed, because past orders keep a record of it. Leave expiry blank for no end date.
          </p>
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Usage</h2>
          <dl className={styles.dl}>
            <dt>Times used</dt>
            <dd>
              {c.usedCount}
              {c.usageLimit != null ? ` of ${c.usageLimit}` : ' (no limit)'}
            </dd>
            <dt>Discount</dt>
            <dd>{c.discountPct}%</dd>
            <dt>Expires</dt>
            <dd>{c.expiresAt ? when(c.expiresAt) : 'Never'}</dd>
            <dt>Type</dt>
            <dd>
              {c.creatorSlug ? (
                <Link href={`/admin/creators/${c.creatorSlug}`}>Creator: {c.creatorSlug}</Link>
              ) : (
                'General'
              )}
            </dd>
          </dl>
          <p style={{ marginTop: 16 }}>
            <CouponToggle code={c.code} active={c.active} />
          </p>
        </section>
      </div>
    </main>
  );
}
