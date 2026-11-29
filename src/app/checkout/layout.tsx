import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Checkout — breathEN™ 99% Pure Oxygen Canister',
  description: 'Order breathEN™ oxygen canisters. Secure payment, free shipping across India.',
  robots: { index: false, follow: true },
};

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
