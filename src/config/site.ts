import { SITE_URL } from '@/lib/site-url';

export const siteConfig = {
  name: 'breathEN',
  legalName: 'breathEN',
  tagline: 'Pure 99% Oxygen. Anytime. Anywhere.',
  url: SITE_URL,
  logo: '/assets/logo-white.jpg',
  contact: {
    email: 'info@breathen99.com',
    phone: '+919869323232',
    whatsapp: 'https://wa.me/919869323232',
  },
  social: {
    instagram: 'https://www.instagram.com/breathen_99',
    youtube: 'https://www.youtube.com/@breathENOXYGEN',
    twitter: 'https://twitter.com/Breathen_99',
  },
} as const;
