/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  // The older site stays reachable. A session cookie set by "View older version" serves it at the usual address.
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/',
          has: [{ type: 'cookie', key: 'phishx_version', value: 'classic' }],
          missing: [{ type: 'query', key: 'reset_token' }],
          destination: '/classic',
        },
      ],
      // Phyloc has its own router, so each of its addresses opens the same page.
      afterFiles: [{ source: '/phyloc/:path+', destination: '/phyloc' }],
    };
  },
  // Addresses that were in use before the redesign, such as the pricing link in the browser extension.
  async redirects() {
    const views = {
      pricing: '/pricing', scanner: '/scanner', history: '/history', analytics: '/intel', intel: '/intel', news: '/cyberpulse', cyberpulse: '/cyberpulse', docs: '/docs', documentation: '/docs', api: '/developers', extension: '/extension', security: '/security', vision: '/vision', journey: '/journey', creator: '/creator', privacy: '/privacy', terms: '/terms', admin: '/admin', settings: '/account',
    };
    return [
      ...Object.entries(views).map(([value, destination]) => ({
        source: '/',
        has: [{ type: 'query', key: 'view', value }],
        missing: [{ type: 'cookie', key: 'phishx_version', value: 'classic' }],
        destination,
        permanent: false,
      })),
      { source: '/privacy-policy', destination: '/privacy', permanent: true },
      { source: '/terms-of-service', destination: '/terms', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://checkout.razorpay.com; frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: https: https://www.google-analytics.com https://www.googletagmanager.com; connect-src 'self' https: http://localhost:* ws://localhost:* http://127.0.0.1:* ws://127.0.0.1:* wss: https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com;",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
