import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * The one button. Every button in the product is one of these variants, so colour, size and motion
 * come from the design tokens (src/styles/tokens.css) and nothing is typed in by hand.
 */
export type ButtonVariant = 'dark' | 'light' | 'primary' | 'ghost' | 'link';
export type ButtonSize = 'md' | 'sm';

const BASE =
  'inline-flex items-center justify-center gap-[0.6rem] whitespace-nowrap font-sans font-medium leading-none tracking-[-0.005em] no-underline cursor-pointer transition-[background-color,color,border-color,transform,opacity] duration-300 ease-[var(--ease-out)]';

/** Pill shape. Padding and text size come from the size, so each button has exactly one of each. */
const PILL = 'rounded-(--radius-pill)';

const VARIANT: Record<ButtonVariant, string> = {
  dark: `${PILL} bg-ink text-white hover:bg-ink-hover hover:-translate-y-px`,
  light: `${PILL} bg-white text-ink hover:bg-surface hover:-translate-y-px`,
  primary: `${PILL} bg-red text-white hover:bg-red-deep hover:-translate-y-px`,
  ghost: `${PILL} border border-current bg-transparent text-current hover:bg-white/15 hover:-translate-y-px`,
  link: 'border-b border-current text-current opacity-90 hover:opacity-100',
};

const SIZE: Record<ButtonSize, Record<'pill' | 'link', string>> = {
  md: {
    pill: 'px-(--btn-pad-x) py-(--btn-pad-y) text-(length:--fs-body)',
    link: 'py-[0.3rem] text-(length:--fs-body)',
  },
  sm: {
    pill: 'px-[1.3rem] py-[0.75rem] text-[0.9rem]',
    link: 'py-[0.3rem] text-[0.9rem]',
  },
};

interface ButtonProps {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Opens in a new tab (for off-site links). */
  external?: boolean;
  /** A file download (e.g. a PDF): a plain link that saves the file. */
  download?: boolean;
  arrow?: boolean;
  className?: string;
  children: ReactNode;
}

function Arrow() {
  return (
    <svg
      className="h-[1em] w-[1em] flex-none transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-[3px]"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 8h10M9 4l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Button({
  href,
  variant = 'dark',
  size = 'md',
  external,
  download,
  arrow,
  className,
  children,
}: ButtonProps) {
  const shape = variant === 'link' ? 'link' : 'pill';
  const cls = ['group', BASE, VARIANT[variant], SIZE[size][shape], className].filter(Boolean).join(' ');
  const inner = (
    <>
      <span>{children}</span>
      {arrow && <Arrow />}
    </>
  );
  if (download) {
    return (
      <a href={href} className={cls} download>
        {inner}
      </a>
    );
  }
  if (external) {
    return (
      <a href={href} className={cls} target="_blank" rel="noopener noreferrer">
        {inner}
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  );
}
