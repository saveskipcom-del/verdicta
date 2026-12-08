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
    const directoryCache = [
      {
        key: 'Cache-Control',
        value: 'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
      },
    ];
    const editorialCache = [
      {
        key: 'Cache-Control',
        value: 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600',
      },
    ];
    return [
      { source: '/', headers: directoryCache },
      { source: '/reviews', headers: directoryCache },
      { source: '/categories', headers: directoryCache },
      { source: '/categories/:slug', headers: directoryCache },
      { source: '/domain-review/:domain', headers: directoryCache },
      { source: '/sitemap.xml', headers: directoryCache },
      { source: '/about', headers: editorialCache },
      { source: '/methodology', headers: editorialCache },
      { source: '/editorial-policy', headers: editorialCache },
      { source: '/for-businesses', headers: editorialCache },
      { source: '/reviewer-guidelines', headers: editorialCache },
      { source: '/privacy', headers: editorialCache },
      { source: '/terms', headers: editorialCache },
      { source: '/contact', headers: editorialCache },
    ];
  },
};

export default nextConfig;
