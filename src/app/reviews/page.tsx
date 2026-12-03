import type { Metadata } from 'next';
import { getAllProductSummariesFromD1 } from '@/lib/d1';
import { buildDirectoryJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { DirectoryBrowser } from '@/components/DirectoryBrowser';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'All Independent Product & Website Reviews (2026)',
  description:
    'Explore lab-tested reviews across SaaS productivity suites, AI search & coding tools, cloud hosting, and website builders.',
  path: '/reviews',
  keywords: ['independent software reviews', 'SaaS reviews 2026', 'product benchmarks'],
});

export default async function ReviewsIndexPage() {
  const reviews = await getAllProductSummariesFromD1();

  return (
    <>
      <JsonLd
        data={buildDirectoryJsonLd({
          title: 'All Independent Reviews | Verdicta',
          description:
            'Explore lab-tested reviews across SaaS productivity suites, AI search & coding tools, cloud hosting, and website builders.',
          path: '/reviews',
          reviews,
        })}
      />
      <DirectoryBrowser
        reviews={reviews}
        pageTitle="Independent Reviews Index"
        pageDescription="Every lab-tested website, SaaS platform, AI tool, and hosting provider scored on Verdicta rubric v4.2."
        breadcrumbLabel="Reviews"
      />
    </>
  );
}
