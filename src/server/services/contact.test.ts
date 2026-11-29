import { beforeEach, describe, expect, it, vi } from 'vitest';

const sendEmail = vi.fn();
let alerts: string[] = [];

vi.mock('server-only', () => ({}));
vi.mock('./notification-recipients', () => ({ getNotificationRecipients: async () => alerts }));
vi.mock('./email', () => ({
  sendEmail: (...a: unknown[]) => sendEmail(...a),
}));

const { sendContactMessage } = await import('./contact');

const input = {
  name: 'Riya <b>Sharma</b>',
  email: 'riya@example.com',
  phone: '',
  topic: 'order' as const,
  message: 'Line one\n<script>alert(1)</script>',
  website: '',
};

beforeEach(() => {
  vi.clearAllMocks();
  alerts = ['team@example.com'];
});

describe('sendContactMessage', () => {
  it('sends to the team and puts the visitor in Reply-To', async () => {
    await sendContactMessage(input);
    const msg = sendEmail.mock.calls[0][0];
    expect(msg.to).toEqual(['team@example.com']);
    expect(msg.replyTo).toBe('riya@example.com');
    expect(msg.subject).toContain('About an order');
  });

  it('escapes what the visitor typed in the HTML version', async () => {
    await sendContactMessage(input);
    const html: string = sendEmail.mock.calls[0][0].html;
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<b>Sharma</b>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('falls back to the legal contact address when no team inbox is set', async () => {
    alerts = [];
    await sendContactMessage(input);
    expect(sendEmail.mock.calls[0][0].to).toEqual(['info@breathen99.com']);
  });
});
