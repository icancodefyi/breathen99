const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * The Indian financial year a date falls in (April to March, by India time), e.g. "2025-26".
 * Invoice numbers restart from 1 each financial year.
 */
export function financialYear(date: Date): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const year = ist.getUTCFullYear();
  const startYear = ist.getUTCMonth() >= 3 ? year : year - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

/** e.g. BRE/2025-26/0007 */
export function formatInvoiceNumber(fy: string, seq: number): string {
  return `BRE/${fy}/${String(seq).padStart(4, '0')}`;
}
