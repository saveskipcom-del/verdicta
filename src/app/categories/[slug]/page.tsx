import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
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
    title: `Best ${category.name} Profiles & Reviews (2026)`,
    description: category.description,
    path: `/categories/${category.slug}`,
    keywords: [category.name, ...category.subcategories.slice(0, 6), `${category.name} reviews`],
  });
}

export default async function CategoryDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sub?: string }>;
}) {
  const [{ slug }, { sub }] = await Promise.all([params, searchParams]);
  const category = getCategoryMeta(slug);
  if (!category) notFound();

  if (slug !== category.slug) {
    permanentRedirect(
      sub
        ? `/categories/${category.slug}?sub=${encodeURIComponent(sub)}`
        : `/categories/${category.slug}`
    );
  }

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
        initialSubCategory={sub || null}
        pageTitle={category.name}
        pageDescription={category.description}
        breadcrumbLabel={category.name}
        parentBreadcrumb={{ label: 'All Categories', href: '/categories' }}
      />
    </>
  );
}
