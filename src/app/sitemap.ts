import type { MetadataRoute } from 'next';
import { CATEGORIES, SITE_URL, getReviewPublicUrl } from '@/data/reviews';
import { getAllProductSummariesFromD1 } from '@/lib/d1';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const reviews = await getAllProductSummariesFromD1();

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
      url: `${SITE_URL}/methodology`,
      lastModified: new Date('2026-12-01'),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: new Date('2026-12-04'),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/for-businesses`,
      lastModified: new Date('2026-12-04'),
      changeFrequency: 'monthly',
      priority: 0.75,
    },
    {
      url: `${SITE_URL}/claim`,
      lastModified: new Date('2026-12-04'),
      changeFrequency: 'monthly',
      priority: 0.65,
    },
    {
      url: `${SITE_URL}/editorial-policy`,
      lastModified: new Date('2026-12-01'),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/reviewer-guidelines`,
      lastModified: new Date('2026-12-04'),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/contact`,
      lastModified: new Date('2026-12-04'),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: new Date('2026-12-04'),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified: new Date('2026-12-04'),
      changeFrequency: 'monthly',
      priority: 0.5,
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

  const reviewRoutes: MetadataRoute.Sitemap = reviews.map((r) => ({
    url: getReviewPublicUrl(r),
    lastModified: new Date(r.updatedIso),
    changeFrequency: 'weekly',
    priority: 0.9,
  }));

  return [...staticRoutes, ...categoryRoutes, ...reviewRoutes];
}
