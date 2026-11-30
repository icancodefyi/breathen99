import PageHead from '@/components/admin/PageHead';
import PricingForm from '@/components/admin/PricingForm';
import { packDisplay, PACK_QTYS } from '@/config/pricing';
import { requireAdminPage } from '@/server/services/admin-auth';
import { getPriceTable } from '@/server/services/pricing';

export const dynamic = 'force-dynamic';

export default async function AdminPricingPage() {
  await requireAdminPage();
  const table = await getPriceTable();
  const rows = PACK_QTYS.map((qty) => {
    const pack = table.packs.find((p) => p.qty === qty);
    return {
      qty,
      label: packDisplay[qty].label,
      image: packDisplay[qty].image,
      mrp: String(pack?.mrp ?? ''),
      discountPct: String(pack?.discountPct ?? ''),
      inStock: pack?.inStock !== false,
    };
  });

  return (
    <main className="mx-auto max-w-[1240px] px-[clamp(20px,4vw,48px)] pb-[104px] pt-[clamp(32px,4.5vw,64px)]">
      <PageHead
        eyebrow="Catalogue"
        title="Prices,"
        muted="set once."
        lede="Set each pack's MRP and standard discount. Every price on the store is worked out from the MRP."
      />

      <div>
        <PricingForm rows={rows} />
      </div>
    </main>
  );
}
