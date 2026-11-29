import Image from 'next/image';
import Link from 'next/link';
import styles from './CheckoutHeader.module.css';

export default function CheckoutHeader() {
  return (
    <header className={styles.top}>
      <div className={styles.inner}>
        <Link href="/" className={styles.back}>
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M13 8H3M7 4L3 8l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span className={styles.backFull}>Back to site</span>
          <span className={styles.backShort}>Back</span>
        </Link>
        <Link href="/" className={styles.logo} aria-label="breathEN home">
          <Image src="/assets/brand/logo-mark.png" alt="breathEN" width={1331} height={265} priority />
        </Link>
        <span className={styles.secure}>
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="2.75" y="7" width="10.5" height="6.75" rx="1.75" stroke="currentColor" strokeWidth="1.4" />
            <path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <span>Secure checkout</span>
        </span>
      </div>
    </header>
  );
}
