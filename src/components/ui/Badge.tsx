import type { ReactNode } from 'react';

/** Status labels. Colours come from the status tokens; use them only to show a state. */
export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'dark';

/** Shared base for every badge. */
export const BADGE = 'inline-block rounded-(--radius-pill) px-3 py-1 text-[0.78rem] font-medium leading-[1.4]';

const TONE: Record<BadgeTone, string> = {
  success: 'bg-success-bg text-success',
  warning: 'bg-warning-bg text-warning',
  danger: 'bg-danger-bg text-danger',
  info: 'bg-info-bg text-info',
  neutral: 'bg-white text-ink-3',
  dark: 'bg-ink text-white',
};

/** Which tone a status word should show. Used wherever an order, coupon or fulfilment status is printed. */
const STATUS_TONE: Record<string, BadgeTone> = {
  paid: 'success',
  delivered: 'success',
  active: 'success',
  live: 'success',
  created: 'warning',
  recommended: 'warning',
  'awaiting payment': 'warning',
  failed: 'danger',
  expired: 'danger',
  'used up': 'danger',
  usedup: 'danger',
  required: 'danger',
  shipped: 'info',
  new: 'neutral',
  cancelled: 'neutral',
  off: 'neutral',
  missing: 'neutral',
};

/** The badge classes for a status word, e.g. badgeTone('paid'). Unknown words are neutral. */
export function badgeTone(status: string): string {
  return TONE[STATUS_TONE[status.toLowerCase()] ?? 'neutral'];
}

export default function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`${BADGE} ${TONE[tone]}`}>{children}</span>;
}
