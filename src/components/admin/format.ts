/** Display helpers for the admin pages (server and client safe). */

export const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export const when = (d?: Date | null) =>
  d ? d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) : '—';

export const day = (d?: Date | null) =>
  d ? d.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium' }) : 'Never';

/** Conversion as a whole percentage, e.g. 0.034 -> "3.4%". */
export const pct = (ratio: number) => `${(ratio * 100).toFixed(ratio >= 0.1 ? 0 : 1)}%`;

/** A source tag for display; missing tags read as "(none)". */
export const sourceLabel = (s: string | null | undefined) => s || '(none)';
