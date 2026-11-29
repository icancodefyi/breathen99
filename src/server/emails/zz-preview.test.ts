import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { newOrderAlertEmail, orderConfirmationEmail, orderStatusEmail } from './templates';

const order = {
  publicId: 'a1b2c3d4e5f60718293a4b5c6d7e8f90',
  status: 'paid',
  qty: 3,
  customer: {
    name: 'Riya Sharma',
    phone: '9819250202',
    email: 'riya@example.com',
    address: 'Flat 12, Sunrise Apartments, Linking Road, Bandra West',
    city: 'Mumbai',
    pin: '400050',
    state: 'Maharashtra',
  },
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
  razorpay: { orderId: 'order_QXabc123456789', paymentId: 'pay_QXdef987654321' },
  createdAt: new Date(),
  updatedAt: new Date(),
} as never;
it('writes previews', () => {
  const dir =
    '/private/tmp/claude-501/-Users-zaidrakhange-Developer-Projects-Breathen99/90b54ff3-f3c5-4817-91a7-0f72890fd2bd/scratchpad';
  writeFileSync(dir + '/mail-confirmation.html', orderConfirmationEmail(order, { invoiceAttached: true }).html);
  writeFileSync(
    dir + '/mail-shipped.html',
    orderStatusEmail(order, 'shipped', { courierNote: 'Delhivery AWB 4455667788' }).html,
  );
  writeFileSync(dir + '/mail-delivered.html', orderStatusEmail(order, 'delivered').html);
  writeFileSync(dir + '/mail-alert.html', newOrderAlertEmail(order, ['team@example.com']).html);
});
