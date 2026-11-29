import type { Metadata } from 'next';
import LegalPage from '@/components/layout/LegalPage';
import ContactForm from '@/components/contact/ContactForm';
import { legal } from '@/config/legal';
import { siteConfig } from '@/config/site';

export const metadata: Metadata = {
  title: 'Contact us — breathEN',
  description: 'Questions about an order, a partnership or anything else. Send us a message or WhatsApp us.',
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  return (
    <LegalPage title="Contact us">
      <p>
        Questions about an order, a partnership or anything else? Send us a message below and we will reply, usually
        within one working day. For anything urgent, WhatsApp is the quickest way to reach us.
      </p>

      <ul>
        <li>
          <strong>WhatsApp:</strong> <a href={siteConfig.contact.whatsapp}>+91 98693 23232</a>
        </li>
        <li>
          <strong>Email:</strong> <a href={`mailto:${legal.email}`}>{legal.email}</a>
        </li>
      </ul>

      <h2>Send us a message</h2>
      <ContactForm />
    </LegalPage>
  );
}
