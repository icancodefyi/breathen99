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
    <main className="mx-auto max-w-[1240px] px-[clamp(20px,4vw,48px)] pb-[104px] pt-[clamp(32px,4.5vw,64px)]">
      <PageHead
        eyebrow="Catalogue"
        title="Prices,"
        muted="set once."
        lede="Set each pack's MRP and selling price. Everything on the store follows it."
      />

      <div className="grid items-start gap-4 grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)] max-[1100px]:grid-cols-1 [&>.card]:mb-0">
        <PricingForm rows={rows} />

        <section className="mb-4 rounded-(--radius-card) bg-surface p-[clamp(22px,3vw,36px)]">
          <h2 className="mb-5 mt-0 text-h3 font-medium tracking-[-0.025em] text-ink">Where these prices show</h2>
          <ul className="m-0 grid list-none gap-[18px] p-0 text-[0.95rem] [&_li]:flex [&_li]:flex-col [&_li]:gap-0.5">
            <li>
              <strong>Landing page</strong>
              <span className="text-caption text-ink-3">The buy bar shows the 1-can MRP and price.</span>
            </li>
            <li>
              <strong>Checkout</strong>
              <span className="text-caption text-ink-3">
                Each pack&apos;s MRP, savings, the order summary and the amount charged.
              </span>
            </li>
            <li>
              <strong>New orders</strong>
              <span className="text-caption text-ink-3">
                Each order is priced on the server from these values. Orders already placed keep the price they were
                bought at.
              </span>
            </li>
            <li>
              <strong>Coupons</strong>
              <span className="text-caption text-ink-3">
                A coupon takes its percentage off the pack&apos;s selling price.
              </span>
            </li>
          </ul>
          <p className="text-caption text-ink-3" style={{ marginTop: 12 }}>
            Pack sizes are fixed at 1, 2, 3 and 6 cans. Delivery is always free.
          </p>
        </section>
      </div>
    </main>
  );
}
