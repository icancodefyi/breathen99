import { writeFileSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { business } from '@/config/business';
import type { OrderDoc } from '@/server/models/types';
import { buildInvoicePdf } from './pdf';

const order: OrderDoc = {
  publicId: 'a1b2c3d4e5f60718293a4b5c6d7e8f90',
  status: 'paid',
  customer: {
    name: 'Riya Sharma',
    phone: '9869323232',
    email: 'riya@example.com',
    address: 'Flat 12, Sunrise Apartments, Linking Road, Bandra West',
    city: 'Mumbai',
    pin: '400050',
    state: 'Maharashtra',
  },
  qty: 3,
  pricing: {
    base: 1485,
    packPrice: 1640,
    mrpTotal: 2700,
    bulkPct: 0,
    bulkAmt: 0,
    couponCode: 'RIYA',
    couponPct: 10,
    couponAmt: 164,
    total: 1476,
  },
  payment: { method: 'upi', label: 'UPI · ri****@okaxis' },
  invoice: { number: 'BRE/2025-26/0007', issuedAt: new Date('2025-11-29T08:30:00Z') },
  razorpay: { orderId: 'order_QXabc123456789', paymentId: 'pay_QXdef987654321' },
  createdAt: new Date('2025-11-29T08:28:00Z'),
  updatedAt: new Date('2025-11-29T08:30:00Z'),
  paidAt: new Date('2025-11-29T08:30:00Z'),
};

describe('buildInvoicePdf', () => {
  it('produces a one-page PDF', async () => {
    const bytes = await buildInvoicePdf(order);
    expect(Buffer.from(bytes.slice(0, 5)).toString()).toBe('%PDF-');
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1);
    if (process.env.INVOICE_PREVIEW_PATH) writeFileSync(process.env.INVOICE_PREVIEW_PATH, bytes);
  });

  it('copes with older orders that have no MRP, payment method or email', async () => {
    const old: OrderDoc = {
      ...order,
      customer: { ...order.customer, email: undefined },
      pricing: { ...order.pricing, mrpTotal: undefined, couponCode: null, couponPct: 0, couponAmt: 0, total: 1640 },
      payment: undefined,
    };
    const bytes = await buildInvoicePdf(old);
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1);
  });

  it('does not break on text the font cannot draw', async () => {
    const hindi: OrderDoc = {
      ...order,
      customer: { ...order.customer, name: 'रिया शर्मा', address: 'फ्लैट 12, मुंबई' },
    };
    expect((await PDFDocument.load(await buildInvoicePdf(hindi))).getPageCount()).toBe(1);
  });

  it('refuses an order that has no invoice number yet', async () => {
    await expect(buildInvoicePdf({ ...order, invoice: undefined })).rejects.toThrow();
  });

  it('adds the GST split and registered details when they are configured', async () => {
    const saved = { ...business };
    Object.assign(business, {
      legalName: 'breathEN Wellness Pvt Ltd',
      addressLines: ['Unit 4, Example Industrial Estate', 'Andheri East, Mumbai 400093'],
      state: 'Maharashtra',
      gstin: '27ABCDE1234F1Z5',
      gstRatePct: 18,
      hsn: '2804',
    });
    try {
      const bytes = await buildInvoicePdf(order);
      expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1);
      if (process.env.INVOICE_PREVIEW_PATH_GST) writeFileSync(process.env.INVOICE_PREVIEW_PATH_GST, bytes);
    } finally {
      Object.assign(business, saved);
    }
  });
});
