const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** The date's year and month in India time, so an order at 1 am IST still counts for the right day. */
function istParts(date: Date) {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  return { year: ist.getUTCFullYear(), month: ist.getUTCMonth() + 1 };
}

/**
 * The Indian financial year a date falls in (April to March, by India time), e.g. "2025-26".
 * Invoice numbers restart from 1 each financial year.
 */
export function financialYear(date: Date): string {
  const { year, month } = istParts(date);
  const startYear = month >= 4 ? year : year - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

/** The financial year as used in invoice numbers, e.g. "2026-27" becomes "2627". */
export function financialYearCode(date: Date): string {
  const [start, end] = financialYear(date).split('-');
  return `${start.slice(-2)}${end}`;
}

/** The invoice month in India time, two digits, e.g. "12" for December. */
export function invoiceMonth(date: Date): string {
  return String(istParts(date).month).padStart(2, '0');
}

/** The counter that numbers invoices for one month of one financial year, e.g. "invoice-2627-12". */
export function invoiceCounterId(date: Date): string {
  return `invoice-${financialYearCode(date)}-${invoiceMonth(date)}`;
}

/** e.g. BRE-2627-120001: the financial year, then the month and a four-digit bill number that restarts each month. */
export function formatInvoiceNumber(fyCode: string, month: string, seq: number): string {
  return `BRE-${fyCode}-${month}${String(seq).padStart(4, '0')}`;
}
