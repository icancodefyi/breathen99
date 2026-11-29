import Image from 'next/image';
import Link from 'next/link';

/** Logo-only header shared by the checkout and thank-you pages, so nothing pulls the buyer away. */
export default function CheckoutHeader() {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto grid h-[76px] max-w-[1160px] grid-cols-[1fr_auto_1fr] items-center px-(--gutter)">
        <Link
          href="/"
          className="inline-flex justify-self-start items-center gap-2 text-small text-ink-2 no-underline transition-colors duration-200 hover:text-ink"
        >
          <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M13 8H3M7 4L3 8l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span className="hidden sm:inline">Back to site</span>
          <span className="sm:hidden">Back</span>
        </Link>
        <Link href="/" className="block leading-none" aria-label="breathEN home">
          <Image
            src="/assets/brand/logo-mark.png"
            alt="breathEN"
            width={1331}
            height={265}
            priority
            className="h-auto w-[clamp(112px,12vw,136px)] max-w-none"
          />
        </Link>
        <span className="inline-flex items-center justify-self-end gap-2 text-caption text-ink-2">
          <svg className="h-[15px] w-[15px]" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="2.75" y="7" width="10.5" height="6.75" rx="1.75" stroke="currentColor" strokeWidth="1.4" />
            <path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <span className="hidden sm:inline">Secure checkout</span>
        </span>
      </div>
    </header>
  );
}
