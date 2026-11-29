import Nav from '@/components/layout/Nav';
import Hero from '@/components/home/Hero';
import About from '@/components/home/About';
import WhoItHelps from '@/components/home/WhoItHelps';
import Product from '@/components/home/Product';
import Testimonials from '@/components/home/Testimonials';
import Faq from '@/components/home/Faq';
import FinalCta from '@/components/home/FinalCta';
import SiteFooter from '@/components/home/SiteFooter';
import StickyBuyBar from '@/components/home/StickyBuyBar';
import { getPublicPricing } from '@/server/services/pricing';

// Re-built in the background at most every 5 minutes; saving prices in the admin refreshes it at once.
export const revalidate = 300;

export default async function Home() {
  const pricing = await getPublicPricing();
  const single = pricing.packs.find((p) => p.qty === 1) ?? pricing.packs[0];

  return (
    <>
      <Nav />
      <main>
        <Hero />
        <About />
        <WhoItHelps />
        <Product />
        <Testimonials />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
      <StickyBuyBar mrp={single.mrp} price={single.price} />
    </>
  );
}
