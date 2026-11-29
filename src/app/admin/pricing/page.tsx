import styles from '@/components/admin/admin.module.css';
import PricingForm from '@/components/admin/PricingForm';
import { packDisplay } from '@/config/pricing';
import { requireAdminPage } from '@/server/services/admin-auth';
import { getPriceTable } from '@/server/services/pricing';

export const dynamic = 'force-dynamic';

export default async function AdminPricingPage() {
  await requireAdminPage();
  const table = await getPriceTable();
  const rows = [1, 2, 3, 6].map((qty) => ({
    qty,
    label: packDisplay[qty].label,
    price: String(table.packs.find((p) => p.qty === qty)?.price ?? ''),
  }));

  return (
    <main className={styles.main}>
      <h1 className={styles.h1}>Prices</h1>
      <PricingForm mrp={table.mrpPrice} rows={rows} />
    </main>
  );
}
