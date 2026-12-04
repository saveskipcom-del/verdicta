import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Verdicta — Independent Web & Profile Review Index',
    short_name: 'Verdicta',
    description:
      'Independent lab-tested reviews and verified user ratings for companies, websites, services, SaaS tools, AI apps, and verified profiles.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F8FAFC',
    theme_color: '#2244D8',
    icons: [
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
