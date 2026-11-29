import type { Metadata } from 'next';
import { Inter_Tight } from 'next/font/google';
import './globals.css';
import '../styles/design.css';
import { siteConfig } from '@/config/site';

// New design system: one grotesque family, weights 400–600.
const interTight = Inter_Tight({ subsets: ['latin'], display: 'swap', variable: '--nf-inter-tight' });
const fontVars = interTight.variable;

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: "breathEN — World's First Nose Breathing Oxygen Canister | 99% Pure Oxygen",
  description:
    "breathEN is the world's first nose breathing oxygen canister with 99% pure recreational oxygen. Instant boost for fitness, travel, pollution & stress. No prescription needed. Ships across India.",
  keywords:
    'breathEN, oxygen canister, recreational oxygen, portable oxygen, 99% pure oxygen, nose breathing, oxygen boost, fitness oxygen, altitude sickness, pollution relief',
  openGraph: {
    title: 'breathEN — Pure 99% Oxygen. Anytime. Anywhere.',
    description:
      "World's first nose breathing oxygen canister. Instant refresh for urban living, fitness, travel & stress. Zero side effects.",
    images: ['/assets/brand/shots/can-hero.png'],
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVars}>
      <body>{children}</body>
    </html>
  );
}
