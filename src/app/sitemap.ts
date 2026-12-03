import type { MetadataRoute } from 'next';
import { CATEGORIES, SITE_URL } from '@/data/reviews';
import { getAllReviewsFromD1 } from '@/lib/d1';
import { TOP_COMPARISON_PAIRS } from '@/app/compare/[pair]/page';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const reviews = await getAllReviewsFromD1();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: new Date('2026-12-03'),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/reviews`,
      lastModified: new Date('2026-12-03'),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/categories`,
      lastModified: new Date('2026-12-03'),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/compare`,
      lastModified: new Date('2026-12-03'),
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/methodology`,
      lastModified: new Date('2026-12-01'),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/editorial-policy`,
      lastModified: new Date('2026-12-01'),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/submit`,
      lastModified: new Date('2026-12-01'),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = CATEGORIES.map((c) => ({
    url: `${SITE_URL}/categories/${c.slug}`,
    lastModified: new Date('2026-12-03'),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const comparisonRoutes: MetadataRoute.Sitemap = TOP_COMPARISON_PAIRS.map((pair) => ({
    url: `${SITE_URL}/compare/${pair}`,
    lastModified: new Date('2026-12-03'),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const reviewRoutes: MetadataRoute.Sitemap = reviews.map((r) => ({
    url: `${SITE_URL}/reviews/${r.slug}`,
    lastModified: new Date(r.updatedIso),
    changeFrequency: 'weekly',
    priority: 0.9,
  }));

  return [...staticRoutes, ...categoryRoutes, ...comparisonRoutes, ...reviewRoutes];
}
