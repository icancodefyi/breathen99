import type { ReactNode } from 'react';

/** Panels and cards. Soft surface, large radius, no border, as on the storefront. */
const TONE = {
  surface: 'bg-surface',
  white: 'bg-white border border-line',
  dark: 'bg-ink text-white',
} as const;

export function Card({
  tone = 'surface',
  children,
  className = '',
}: {
  tone?: keyof typeof TONE;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-(--radius-card) p-[clamp(22px,3vw,36px)] ${TONE[tone]} ${className}`}>
      {children}
    </section>
  );
}

/** A figure with a small label, e.g. revenue or orders this week. */
export function Stat({
  label,
  value,
  tone = 'surface',
  accent = false,
  small = false,
}: {
  label: string;
  value: string;
  tone?: 'surface' | 'dark';
  accent?: boolean;
  /** For text values (such as an invoice number): smaller and kept on one line. */
  small?: boolean;
}) {
  const dark = tone === 'dark';
  return (
    <div className={`rounded-(--radius-tile) px-[26px] py-6 ${dark ? 'bg-ink text-white' : 'bg-surface'}`}>
      <div className={`text-eyebrow font-medium uppercase tracking-[0.14em] ${dark ? 'text-white/60' : 'text-ink-3'}`}>
        {label}
      </div>
      <div
        className={`mt-3 font-medium leading-none tabular-nums ${small ? 'whitespace-nowrap text-[clamp(1.05rem,1.5vw,1.3rem)] tracking-[-0.01em]' : 'text-[clamp(1.8rem,2.6vw,2.4rem)] tracking-[-0.04em]'} ${accent && !dark ? 'text-red' : ''}`}
      >
        {value}
      </div>
    </div>
  );
}
