const isDev = process.env.NODE_ENV !== 'production';
// Only ask browsers to upgrade http:// files when the site itself is served over https.
// Otherwise every stylesheet, script and image on a plain-http site is blocked.
const isHttps = (process.env.NEXT_PUBLIC_SITE_URL || '').startsWith('https://');

/**
 * Content Security Policy.
 * - Razorpay Checkout needs its script, an iframe, XHR and images from *.razorpay.com.
 * - 'unsafe-inline' for scripts is required for Next's inline bootstrap while pages are static.
 *   (A nonce-based CSP would force dynamic rendering; revisit if/when pages go dynamic.)
 * - 'unsafe-eval' is only added in development (React dev tooling).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${isDev ? "'unsafe-eval' " : ''}https://checkout.razorpay.com https://*.razorpay.com`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob: https://*.razorpay.com https://i.ytimg.com",
  "connect-src 'self' https://*.razorpay.com https://lumberjack.razorpay.com",
  'frame-src https://*.razorpay.com https://www.youtube-nocookie.com',
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  ...(isDev || !isHttps ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // Serve image files as they are. The optimiser's /_next/image route returns 404 for
    // several sizes on the Netlify deploy, so photos were missing on the live site.
    unoptimized: true,
    formats: ['image/avif', 'image/webp'],
  },
  async headers() {
    const privateArea = [
      { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
      { key: 'Cache-Control', value: 'no-store' },
    ];
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/admin/:path*', headers: privateArea },
      { source: '/api/admin/:path*', headers: privateArea },
      { source: '/creators/:path*', headers: privateArea },
      { source: '/api/creators/:path*', headers: privateArea },
    ];
  },
};

module.exports = nextConfig;
