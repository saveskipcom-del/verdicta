import type { Metadata } from 'next';
import { getCategoryMeta, type CategorySlug } from '@/data/reviews';
import { getAllProductSummariesFromD1 } from '@/lib/d1';
import { buildDirectoryJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { DirectoryBrowser } from '@/components/DirectoryBrowser';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'All Independent Profile & Website Reviews (2026)',
  description:
    'Explore lab-tested reviews across SaaS productivity suites, AI search & coding tools, cloud hosting, website builders, fintech, e-commerce, security, and developer tools.',
  path: '/reviews',
  keywords: ['independent software reviews', 'SaaS reviews 2026', 'product benchmarks'],
});

export default async function ReviewsIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const [{ category }, reviews] = await Promise.all([
    searchParams,
    getAllProductSummariesFromD1(),
  ]);
  const matchedCat = category ? getCategoryMeta(category) : undefined;
  const initialCategory = (matchedCat?.slug as CategorySlug | undefined) ?? null;
  const jsonLdReviews = initialCategory
    ? reviews.filter((r) => r.category === initialCategory)
    : reviews;

  return (
    <>
      <JsonLd
        data={buildDirectoryJsonLd({
          title: matchedCat ? `${matchedCat.name} Reviews | Verdicta` : 'All Independent Reviews | Verdicta',
          description:
            matchedCat?.description ||
            'Explore lab-tested reviews across SaaS productivity suites, AI search & coding tools, cloud hosting, website builders, fintech, e-commerce, security, and developer tools.',
          path: matchedCat ? `/reviews?category=${matchedCat.slug}` : '/reviews',
          reviews: jsonLdReviews,
          category: matchedCat,
        })}
      />
      <DirectoryBrowser
        reviews={reviews}
        initialCategory={initialCategory}
        pageTitle={matchedCat ? `${matchedCat.name} Reviews` : 'Independent Reviews Index'}
        pageDescription={
          matchedCat?.description ||
          'Every lab-tested website, SaaS platform, AI tool, and cloud service scored on Verdicta rubric v4.2.'
        }
        breadcrumbLabel={matchedCat ? matchedCat.name : 'Reviews'}
      />
    </>
  );
}
