import styles from '@/components/admin/admin.module.css';
import PageHead from '@/components/admin/PageHead';
import PricingForm from '@/components/admin/PricingForm';
import { packDisplay } from '@/config/pricing';
import { requireAdminPage } from '@/server/services/admin-auth';
import { getPriceTable } from '@/server/services/pricing';

export const dynamic = 'force-dynamic';

export default async function AdminPricingPage() {
  await requireAdminPage();
  const table = await getPriceTable();
  const rows = [1, 2, 3, 6].map((qty) => {
    const pack = table.packs.find((p) => p.qty === qty);
    return {
      qty,
      label: packDisplay[qty].label,
      image: packDisplay[qty].image,
      mrp: String(pack?.mrp ?? ''),
      price: String(pack?.price ?? ''),
    };
  });

  return (
    <main className={styles.main}>
      <PageHead
        eyebrow="Catalogue"
        title="Prices,"
        muted="set once."
        lede="Set each pack's MRP and selling price. Everything on the store follows it."
      />

      <div className={styles.splitWide}>
        <PricingForm rows={rows} />

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Where these prices show</h2>
          <ul className={styles.checkList}>
            <li>
              <strong>Landing page</strong>
              <span className={styles.muted}>The buy bar shows the 1-can MRP and price.</span>
            </li>
            <li>
              <strong>Checkout</strong>
              <span className={styles.muted}>
                Each pack&apos;s MRP, savings, the order summary and the amount charged.
              </span>
            </li>
            <li>
              <strong>New orders</strong>
              <span className={styles.muted}>
                Each order is priced on the server from these values. Orders already placed keep the price they were
                bought at.
              </span>
            </li>
            <li>
              <strong>Coupons</strong>
              <span className={styles.muted}>A coupon takes its percentage off the pack&apos;s selling price.</span>
            </li>
          </ul>
          <p className={styles.muted} style={{ marginTop: 12 }}>
            Pack sizes are fixed at 1, 2, 3 and 6 cans. Delivery is always free.
          </p>
        </section>
      </div>
    </main>
  );
}
