import type { Metadata } from 'next';
import { getAllProductSummariesFromD1 } from '@/lib/d1';
import { buildDirectoryJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { DirectoryBrowser } from '@/components/DirectoryBrowser';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Category Directory & Product Index',
  description:
    'Browse and filter top-rated websites, SaaS tools, AI apps, and web hosting providers by editorial score and verified user ratings.',
  path: '/categories',
  keywords: ['software directory', 'SaaS leaderboard', 'AI tools index', 'web hosting ratings'],
});

export default async function CategoriesPage() {
  const reviews = await getAllProductSummariesFromD1();

  return (
    <>
      <JsonLd
        data={buildDirectoryJsonLd({
          title: 'Web & Product Directory | Verdicta',
          description:
            'Filter 1,240 independent reviews by category, pricing model, and verified user score.',
          path: '/categories',
          reviews,
        })}
      />
      <DirectoryBrowser
        reviews={reviews}
        pageTitle="Web & Product Directory"
        pageDescription="Filter 1,240 independent reviews by category, pricing model, and verified user score."
        breadcrumbLabel="All Categories"
      />
    </>
  );
}
