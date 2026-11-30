import { beforeEach, describe, expect, it, vi } from 'vitest';

type Doc = Record<string, unknown> & { emails?: Record<string, Date> };
let doc: Doc;
const sendEmail = vi.fn();
let alerts: string[] = [];
const renderInvoice = vi.fn();

vi.mock('@/server/models/collections', () => ({
  ordersCol: async () => ({
    findOne: async () => doc,
    findOneAndUpdate: async (filter: Record<string, unknown>, update: { $set: Record<string, Date> }) => {
      const [field] = Object.keys(update.$set);
      const key = field.split('.')[1];
      if (filter.publicId !== doc.publicId || doc.status !== 'paid' || doc.emails?.[key]) return null;
      doc.emails = { ...doc.emails, [key]: update.$set[field] };
      return doc;
    },
    updateOne: async (_f: unknown, update: { $unset: Record<string, string> }) => {
      const key = Object.keys(update.$unset)[0].split('.')[1];
      delete doc.emails?.[key];
    },
  }),
}));
vi.mock('./notification-recipients', () => ({ getNotificationRecipients: async () => alerts }));
vi.mock('./email', () => ({
  isEmailConfigured: () => true,

  sendEmail: (...a: unknown[]) => sendEmail(...a),
}));
vi.mock('./invoices', () => ({ renderInvoice: (...a: unknown[]) => renderInvoice(...a) }));
vi.mock('@/server/emails/templates', () => ({
  orderConfirmationEmail: () => ({ kind: 'confirmation' }),
  newOrderAlertEmail: (_o: unknown, to: string[]) => ({ kind: 'alert', to }),
  orderStatusEmail: (_o: unknown, status: string) => ({ kind: `status:${status}`, to: 'buyer@example.com' }),
}));

const { sendFulfilmentEmailOnce, sendOrderEmailsOnce } = await import('./notifications');

beforeEach(() => {
  vi.clearAllMocks();
  alerts = ['founder@example.com'];
  doc = { publicId: 'abc', status: 'paid', customer: { email: 'buyer@example.com' } };
  sendEmail.mockResolvedValue(undefined);
  renderInvoice.mockResolvedValue({
    filename: 'invoice.pdf',
    content: Buffer.from('%PDF-1.7'),
    number: 'BRE/2025-26/0001',
  });
});

describe('sendOrderEmailsOnce', () => {
  it('sends only the alert when the customer gave no email', async () => {
    doc = { publicId: 'abc', status: 'paid', customer: {} };
    await sendOrderEmailsOnce('abc');
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(doc.emails?.confirmationAt).toBeUndefined();
    expect(doc.emails?.alertAt).toBeDefined();
  });

  it('sends the confirmation and the alert once', async () => {
    await sendOrderEmailsOnce('abc');
    expect(sendEmail).toHaveBeenCalledTimes(2);
  });

  it('does not send again when called a second time (verify + sync race)', async () => {
    await sendOrderEmailsOnce('abc');
    await sendOrderEmailsOnce('abc');
    expect(sendEmail).toHaveBeenCalledTimes(2);
  });

  it('two concurrent calls still send each email only once', async () => {
    await Promise.all([sendOrderEmailsOnce('abc'), sendOrderEmailsOnce('abc')]);
    expect(sendEmail).toHaveBeenCalledTimes(2);
  });

  it('sends nothing for an unpaid order', async () => {
    doc.status = 'created';
    await sendOrderEmailsOnce('abc');
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('skips the alert when no founder recipients are configured', async () => {
    alerts = [];
    await sendOrderEmailsOnce('abc');
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  it('releases the claim on failure so a later attempt can retry, and never throws', async () => {
    sendEmail.mockRejectedValueOnce(new Error('smtp down'));
    await expect(sendOrderEmailsOnce('abc')).resolves.toBeUndefined();
    expect(doc.emails?.confirmationAt).toBeUndefined();
    await sendOrderEmailsOnce('abc');
    expect(doc.emails?.confirmationAt).toBeInstanceOf(Date);
  });

  it('attaches the invoice PDF to the customer confirmation, but not to the founder alert', async () => {
    await sendOrderEmailsOnce('abc');
    const sent = sendEmail.mock.calls.map(
      (c) => c[0] as { kind: string; attachments?: { filename: string; contentType: string }[] },
    );
    const confirmation = sent.find((m) => m.kind === 'confirmation');
    const alert = sent.find((m) => m.kind === 'alert');
    expect(confirmation?.attachments?.[0]).toMatchObject({ filename: 'invoice.pdf', contentType: 'application/pdf' });
    expect(alert?.attachments).toBeUndefined();
  });

  it('still sends the confirmation when the invoice cannot be made', async () => {
    renderInvoice.mockRejectedValue(new Error('pdf failed'));
    await sendOrderEmailsOnce('abc');
    const confirmation = sendEmail.mock.calls
      .map((c) => c[0] as { kind: string; attachments?: unknown })
      .find((m) => m.kind === 'confirmation');
    expect(confirmation).toBeDefined();
    expect(confirmation?.attachments).toBeUndefined();
    expect(doc.emails?.confirmationAt).toBeInstanceOf(Date);
  });

  it('emails a status once, and never twice for the same status', async () => {
    await sendFulfilmentEmailOnce('abc', 'shipped', 'AWB 1');
    await sendFulfilmentEmailOnce('abc', 'shipped', 'AWB 1');
    const kinds = sendEmail.mock.calls.map((c) => (c[0] as { kind: string }).kind);
    expect(kinds.filter((k) => k === 'status:shipped')).toHaveLength(1);
  });

  it('emails each different status (shipped, then delivered)', async () => {
    await sendFulfilmentEmailOnce('abc', 'shipped');
    await sendFulfilmentEmailOnce('abc', 'delivered');
    const kinds = sendEmail.mock.calls.map((c) => (c[0] as { kind: string }).kind);
    expect(kinds).toEqual(['status:shipped', 'status:delivered']);
  });

  it('sends no status email when the customer gave no address', async () => {
    doc = { publicId: 'abc', status: 'paid', customer: {} };
    await sendFulfilmentEmailOnce('abc', 'shipped');
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('sends nothing for an order that is not paid', async () => {
    doc.status = 'created';
    await sendFulfilmentEmailOnce('abc', 'cancelled');
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('still sends the admin alert to every other address when one address fails', async () => {
    alerts = ['bad@example.com', 'good@example.com'];
    sendEmail.mockImplementation(async (msg: { to?: string[] }) => {
      if (msg && msg.to?.[0] === 'bad@example.com') throw new Error('550 no such user');
    });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    await sendOrderEmailsOnce('abc');
    const alertTo = sendEmail.mock.calls
      .map((c) => (c[0] as { to?: string[] }).to?.[0])
      .filter((t) => t?.includes('example.com'));
    expect(alertTo).toEqual(expect.arrayContaining(['bad@example.com', 'good@example.com']));
    expect(doc.emails?.alertAt).toBeDefined();
    errorSpy.mockRestore();
  });
});
