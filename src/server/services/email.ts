import 'server-only';
import nodemailer, { type Transporter } from 'nodemailer';
import { getServerEnv } from '@/lib/env';
import { siteConfig } from '@/config/site';

export interface EmailMessage {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  attachments?: { filename: string; content: Buffer; contentType: string }[];
  /** Where a reply should go, e.g. the customer who used the contact form. */
  replyTo?: string;
}

declare global {
  var _mailTransport: Transporter | undefined;
}

/** Gmail shows app passwords in groups of four ("abcd efgh ijkl mnop"); strip the spaces. */
const cleanPassword = (p: string) => p.replace(/\s+/g, '');

export function isEmailConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.GMAIL_USER && env.GMAIL_APP_PASSWORD);
}

function getTransport(user: string, pass: string): Transporter {
  // Reuse the SMTP connection across warm serverless invocations.
  global._mailTransport ??= nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass: cleanPassword(pass) },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return global._mailTransport;
}

/**
 * Sends through Gmail SMTP. Throws on failure so callers can release their claim and retry.
 * The mail always goes out as the Gmail account that signs in. A different From address (such as
 * info@ when that mailbox is not set up in Gmail) gets rejected or junked, so replies go to the store
 * inbox instead.
 */
export async function sendEmail(msg: EmailMessage): Promise<void> {
  const { GMAIL_USER, GMAIL_APP_PASSWORD } = getServerEnv();
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) throw new Error('Email is not configured');

  await getTransport(GMAIL_USER, GMAIL_APP_PASSWORD).sendMail({
    from: `${siteConfig.name} <${GMAIL_USER}>`,
    to: msg.to,
    subject: msg.subject,
    html: msg.html,
    text: msg.text,
    attachments: msg.attachments,
    replyTo: msg.replyTo ?? siteConfig.contact.email,
  });
}
