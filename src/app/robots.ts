import type { MetadataRoute } from 'next';
import { siteConfig } from '@/config/site';

/** Lets search engines crawl the store, but keeps the admin and checkout pages out of search. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/creators', '/api/', '/checkout', '/thankyou'] },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
