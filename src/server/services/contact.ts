import 'server-only';
import { legal } from '@/config/legal';
import { escapeHtml as h, oneLine } from '@/lib/html';
import { CONTACT_TOPICS, type ContactInput } from '@/lib/validation/contact';
import { sendEmail } from './email';
import { getNotificationRecipients } from './notification-recipients';

const TOPIC_LABEL: Record<(typeof CONTACT_TOPICS)[number], string> = {
  order: 'About an order',
  partnership: 'Partnership or collaboration',
  other: 'Something else',
};

/** Emails the message to the team. The sender's address goes in Reply-To so replying just works. */
export async function sendContactMessage(input: ContactInput) {
  const to = await getNotificationRecipients();
  const recipients = to.length > 0 ? to : [legal.email];
  const topic = TOPIC_LABEL[input.topic];
  const reach = [input.email, input.phone].filter(Boolean).join(' · ');
  const subject = oneLine(`Website enquiry: ${topic} — ${input.name}`);

  const rows = [
    ['Name', input.name],
    ['Reach', reach],
    ['Topic', topic],
  ]
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 0;color:#777;width:110px;vertical-align:top">${h(k)}</td><td style="padding:6px 0">${h(v)}</td></tr>`,
    )
    .join('');

  await sendEmail({
    to: recipients,
    subject,
    replyTo: input.email,
    html: `<!doctype html><html><body style="font-family:Arial,Helvetica,sans-serif;color:#1a1a1a">
<h2 style="font-size:18px;margin:0 0 12px">New message from the website</h2>
<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px">${rows}</table>
<p style="font-size:14px;line-height:1.6;white-space:pre-wrap;margin:16px 0 0;border-left:3px solid #e4231b;padding-left:12px">${h(input.message)}</p>
</body></html>`,
    text: [
      'New message from the website',
      '',
      `Name: ${input.name}`,
      `Reach: ${reach}`,
      `Topic: ${topic}`,
      '',
      input.message,
    ].join('\n'),
  });
}
