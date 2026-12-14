/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  headers: async () => [
    {
      source: '/sw.js',
      headers: [
        { key: 'Cache-Control', value: 'no-cache' },
        { key: 'Service-Worker-Allowed', value: '/' },
      ],
    },
  ],
  rewrites: async () => [
    {
      source: '/__/auth/:path*',
      destination: `https://${process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'baby-steps-aonelabs.firebaseapp.com'}/__/auth/:path*`,
    },
  ],
};

module.exports = nextConfig;
