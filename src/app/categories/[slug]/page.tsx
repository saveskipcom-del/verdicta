import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CATEGORIES, getCategoryMeta, type CategorySlug } from '@/data/reviews';
import { getAllProductSummariesFromD1 } from '@/lib/d1';
import { buildDirectoryJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { DirectoryBrowser } from '@/components/DirectoryBrowser';

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategoryMeta(slug);
  if (!category) {
    return buildPageMetadata({
      title: 'Category Not Found',
      description: 'Requested category does not exist.',
      path: `/categories/${slug}`,
    });
  }
  return buildPageMetadata({
    title: `Best ${category.name} Tools (2026) — Independent Leaderboard`,
    description: category.description,
    path: `/categories/${category.slug}`,
    keywords: [category.name, `${category.name} reviews`, `best ${category.name} 2026`],
  });
}

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = getCategoryMeta(slug);
  if (!category) notFound();

  const allReviews = await getAllProductSummariesFromD1();
  const categoryReviews = allReviews.filter((r) => r.category === category.slug);

  return (
    <>
      <JsonLd
        data={buildDirectoryJsonLd({
          title: `${category.name} Directory | Verdicta`,
          description: category.description,
          path: `/categories/${category.slug}`,
          reviews: categoryReviews,
          category,
        })}
      />
      <DirectoryBrowser
        reviews={allReviews}
        initialCategory={category.slug as CategorySlug}
        pageTitle={category.name}
        pageDescription={category.description}
        breadcrumbLabel={category.name}
        parentBreadcrumb={{ label: 'All Categories', href: '/categories' }}
      />
    </>
  );
}
