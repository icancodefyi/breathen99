import type { ReactNode } from 'react';

/**
 * Typography. These are the only headings and text styles in the product. Sizes, tracking and line
 * heights come from the type scale in src/app/globals.css (text-display, text-h2, ...). Weight is
 * 400 for body and 500 for anything emphasised. Nothing heavier is used.
 */

/** Small uppercase label above a heading, e.g. "CHECKOUT". */
export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`mb-3.5 block text-eyebrow font-medium uppercase text-ink-3 ${className}`}>{children}</span>;
}

/** Page title. Pass `muted` for the grey second half of a headline, as on the storefront. */
export function Display({
  children,
  muted,
  className = '',
}: {
  children: ReactNode;
  muted?: string;
  className?: string;
}) {
  return (
    <h1 className={`m-0 text-display font-medium text-ink ${className}`}>
      {children}
      {muted && (
        <>
          {' '}
          <span className="text-ink-3">{muted}</span>
        </>
      )}
    </h1>
  );
}

/** Section heading. */
export function H2({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <h2 className={`m-0 text-h2 font-medium text-ink ${className}`}>{children}</h2>;
}

/** Card or panel heading. */
export function H3({ children, className = '', id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <h3 id={id} className={`m-0 text-h3 font-medium text-ink ${className}`}>
      {children}
    </h3>
  );
}

/** Body copy. */
export function Lede({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`m-0 max-w-[56ch] text-body-lg text-ink-2 ${className}`}>{children}</p>;
}

/** Helper text under a form field, table cell or card. */
export function Caption({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`m-0 text-caption text-ink-3 ${className}`}>{children}</p>;
}
