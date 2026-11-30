import { describe, expect, it } from 'vitest';
import {
  financialYear,
  financialYearCode,
  formatInvoiceNumber,
  invoiceCounterId,
  invoiceMonth,
} from './invoice-number';
import { describePayment, maskVpa } from './payment-details';
import { splitInclusiveTax } from './tax';

describe('invoice numbers', () => {
  it('uses the April–March financial year in India time', () => {
    expect(financialYear(new Date('2025-11-29T10:00:00Z'))).toBe('2025-26');
    expect(financialYear(new Date('2026-02-10T10:00:00Z'))).toBe('2025-26');
    expect(financialYear(new Date('2026-04-01T00:00:00+05:30'))).toBe('2026-27');
  });

  it('puts the last minutes of 31 March in the old year, by India time', () => {
    expect(financialYear(new Date('2026-03-31T23:30:00+05:30'))).toBe('2025-26');
    expect(financialYear(new Date('2026-03-31T19:00:00Z'))).toBe('2026-27'); // 00:30 IST on 1 April
  });

  it('writes the financial year as four digits, e.g. 2627', () => {
    expect(financialYearCode(new Date('2026-11-30T10:00:00Z'))).toBe('2627');
    expect(financialYearCode(new Date('2027-05-01T10:00:00Z'))).toBe('2728');
  });

  it('uses the month in India time, so the counter is per month', () => {
    expect(invoiceMonth(new Date('2026-11-30T10:00:00Z'))).toBe('11');
    expect(invoiceMonth(new Date('2026-03-31T19:00:00Z'))).toBe('04'); // 00:30 IST on 1 April
    expect(invoiceCounterId(new Date('2026-12-02T10:00:00Z'))).toBe('invoice-2627-12');
  });

  it('formats BRE-<FY>-<MM><bill no>, with the bill number padded to four digits', () => {
    expect(formatInvoiceNumber('2627', '12', 1)).toBe('BRE-2627-120001');
    expect(formatInvoiceNumber('2627', '12', 25)).toBe('BRE-2627-120025');
    expect(formatInvoiceNumber('2627', '04', 12345)).toBe('BRE-2627-0412345');
  });
});

describe('GST split', () => {
  it('splits an inclusive 18% total into taxable value and equal CGST + SGST', () => {
    const t = splitInclusiveTax(1180, 18, true);
    expect(t).toEqual({ taxablePaise: 100000, cgstPaise: 9000, sgstPaise: 9000, igstPaise: 0 });
  });

  it('uses IGST for another state', () => {
    const t = splitInclusiveTax(1180, 18, false);
    expect(t.igstPaise).toBe(18000);
    expect(t.cgstPaise + t.sgstPaise).toBe(0);
  });

  it('always adds back to the total, even when it does not divide evenly', () => {
    for (const total of [495, 1215, 1640, 2700, 1476]) {
      const t = splitInclusiveTax(total, 18, true);
      expect(t.taxablePaise + t.cgstPaise + t.sgstPaise + t.igstPaise).toBe(total * 100);
    }
  });
});

describe('payment descriptions', () => {
  it('shows a card by network and last four only', () => {
    expect(describePayment({ method: 'card', card: { last4: '4242', network: 'Visa', type: 'credit' } }).label).toBe(
      'Card · Visa •••• 4242 (credit card)',
    );
  });

  it('masks a UPI ID', () => {
    expect(maskVpa('riya.sharma@okaxis')).toBe('ri****@okaxis');
    expect(describePayment({ method: 'upi', vpa: 'riya.sharma@okaxis' }).label).toBe('UPI · ri****@okaxis');
  });

  it('names net banking, wallets and unknown methods', () => {
    expect(describePayment({ method: 'netbanking', bank: 'HDFC' }).label).toBe('Net banking · HDFC');
    expect(describePayment({ method: 'wallet', wallet: 'paytm' }).label).toBe('Wallet · paytm');
    expect(describePayment({}).label).toBe('Online payment');
  });
});
