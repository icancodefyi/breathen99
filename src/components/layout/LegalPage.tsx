import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import { legal, legalLinks } from '@/config/legal';
import { Caption, Display } from '@/components/ui/Type';

/** Policy and information pages. Typography comes from the design system; the body copy styles below apply to any HTML inside. */
export default function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <header className="flex items-center justify-between border-b border-line bg-white px-6 py-3.5">
        <Link href="/" aria-label={`${siteConfig.name} home`} className="flex">
          <Image src={siteConfig.logo} alt={siteConfig.name} width={120} height={36} className="object-contain" />
        </Link>
        <Link href="/" className="text-small text-ink-3 no-underline transition-colors duration-200 hover:text-ink">
          ← Back to site
        </Link>
      </header>
      <main className="mx-auto max-w-[760px] px-5 pb-20 pt-14 leading-[1.7] text-ink-2">
        <Display>{title}</Display>
        <Caption className="mb-9 mt-2">Last updated: {legal.lastUpdated}</Caption>
        <div className="[&_a]:text-red [&_a]:underline [&_h2]:mb-2.5 [&_h2]:mt-8 [&_h2]:text-h4 [&_h2]:font-medium [&_h2]:text-ink [&_li]:mb-1.5 [&_p]:mb-3.5 [&_ul]:mb-4 [&_ul]:ml-5">
          {children}
        </div>
      </main>
      <div role="contentinfo" className="border-t border-line px-5 py-6 text-center text-caption text-ink-3">
        <div role="navigation" aria-label="Legal" className="mb-2.5 flex flex-wrap justify-center gap-x-5 gap-y-2">
          {legalLinks.map((l) => (
            <Link key={l.href} href={l.href} className="text-ink-3 no-underline hover:text-red">
              {l.label}
            </Link>
          ))}
        </div>
        © {new Date().getFullYear()} {siteConfig.name}
      </div>
    </>
  );
}
