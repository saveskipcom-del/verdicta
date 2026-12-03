import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Verdicta — Independent Web & Product Review Index',
    short_name: 'Verdicta',
    description:
      'Independent lab-tested reviews, verified user ratings, and side-by-side comparisons for websites, SaaS tools, AI apps, and digital products.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAF8FF',
    theme_color: '#0037B0',
    icons: [
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
