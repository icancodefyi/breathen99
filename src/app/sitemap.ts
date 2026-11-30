import type { MetadataRoute } from 'next';
import { siteConfig } from '@/config/site';

/** The public pages of the store. */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ['', '/contact', '/privacy-policy', '/refund-policy', '/shipping-policy', '/terms'];
  return pages.map((path) => ({
    url: `${siteConfig.url}${path}`,
    changeFrequency: 'monthly',
    priority: path === '' ? 1 : 0.5,
  }));
}
