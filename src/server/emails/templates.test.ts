import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_SITE_URL = 'https://shop.test';
});

const { newOrderAlertEmail, orderConfirmationEmail, orderRef, orderStatusEmail } = await import('./templates');

const order = {
  publicId: 'abcdef0123456789abcdef0123456789',
  status: 'paid',
  qty: 2,
  customer: {
    name: '<script>alert(1)</script> Rahul',
    phone: '9876543210',
    email: 'r@example.com',
    address: '12 "Main" St & <b>Lane</b>',
    city: 'Mumbai',
    pin: '400001',
    state: 'Maharashtra',
  },
  pricing: {
    base: 990,
    packPrice: 990,
    bulkPct: 0,
    bulkAmt: 0,
    couponCode: 'FIRST10',
    couponPct: 10,
    couponAmt: 99,
    total: 891,
  },
  razorpay: { orderId: 'order_1', paymentId: 'pay_1' },
} as never;

describe('order emails', () => {
  it('builds a short, upper-case order reference', () => {
    expect(orderRef(order)).toBe('ABCDEF01');
  });

  it('escapes customer-supplied text in the confirmation HTML', () => {
    const { html, to } = orderConfirmationEmail(order);
    expect(to).toBe('r@example.com');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<b>Lane</b>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('&amp;');
  });

  it('includes the amount and reference in subject and text', () => {
    const msg = orderConfirmationEmail(order);
    expect(msg.subject).toContain('ABCDEF01');
    expect(msg.text).toContain('₹891');
  });

  it('escapes the founder alert and links to the admin page', () => {
    const msg = newOrderAlertEmail(order, ['founder@example.com']);
    expect(msg.html).not.toContain('<script>');
    expect(msg.html).toContain('https://shop.test/admin/orders/abcdef0123456789abcdef0123456789');
    expect(msg.to).toEqual(['founder@example.com']);
    expect(msg.subject).not.toMatch(/[\r\n]/);
  });
});

describe('order status emails', () => {
  it('tells the customer their order has shipped, with the courier note when given', () => {
    const m = orderStatusEmail(order as never, 'shipped', { courierNote: 'Delhivery AWB 12345' });
    expect(m.to).toBe('r@example.com');
    expect(m.subject).toContain('is on its way');
    expect(m.text).toContain('Courier and tracking: Delhivery AWB 12345');
    expect(m.html).toContain('Delhivery AWB 12345');
  });

  it('leaves the courier line out when no note was entered', () => {
    const m = orderStatusEmail(order as never, 'shipped');
    expect(m.text).not.toContain('Courier and tracking');
  });

  it('never shows a courier note on a delivered or cancelled email', () => {
    expect(orderStatusEmail(order as never, 'delivered', { courierNote: 'x' }).text).not.toContain('Courier');
    expect(orderStatusEmail(order as never, 'cancelled', { courierNote: 'x' }).text).not.toContain('Courier');
  });

  it('points a cancelled order to the refund policy without promising a refund', () => {
    const m = orderStatusEmail(order as never, 'cancelled');
    expect(m.subject).toContain('has been cancelled');
    expect(m.text).toContain('Refund & Cancellation Policy');
    expect(m.text).not.toMatch(/refund (has been|will be) (issued|paid)/i);
  });

  it('escapes the customer name in the HTML', () => {
    expect(orderStatusEmail(order as never, 'delivered').html).not.toContain('<script>');
  });
});

describe('order confirmation wording', () => {
  it('says the invoice is attached only when it really is', () => {
    expect(orderConfirmationEmail(order as never, { invoiceAttached: true }).text).toContain('attached as a PDF');
    const without = orderConfirmationEmail(order as never, { invoiceAttached: false }).text;
    expect(without).not.toContain('attached');
    expect(without).toContain('/api/orders/');
  });
});
