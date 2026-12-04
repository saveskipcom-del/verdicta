import type { NextConfig } from 'next';
import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';

initOpenNextCloudflareForDev();

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
    ],
  },
  poweredByHeader: false,
  compress: true,
  async headers() {
    const publicCache = [
      {
        key: 'Cache-Control',
        value: 'public, max-age=0, s-maxage=30, stale-while-revalidate=120',
      },
    ];
    return [
      { source: '/', headers: publicCache },
      { source: '/reviews', headers: publicCache },
      { source: '/categories', headers: publicCache },
      { source: '/categories/:slug', headers: publicCache },
      { source: '/domain-review/:domain', headers: publicCache },
      { source: '/about', headers: publicCache },
      { source: '/methodology', headers: publicCache },
      { source: '/editorial-policy', headers: publicCache },
      { source: '/for-businesses', headers: publicCache },
      { source: '/reviewer-guidelines', headers: publicCache },
      { source: '/privacy', headers: publicCache },
      { source: '/terms', headers: publicCache },
      { source: '/contact', headers: publicCache },
    ];
  },
};

export default nextConfig;
