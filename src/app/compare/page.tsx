import Link from 'next/link';
import type { Metadata } from 'next';
import { PRODUCT_REVIEWS } from '@/data/reviews';
import { buildCanonical, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { CompareClient } from '@/components/CompareClient';

export const metadata: Metadata = buildPageMetadata({
  title: 'Side-by-Side Tool & Website Comparison Matrix',
  description:
    'Compare up to 3 websites, SaaS apps, AI tools, or hosting platforms side-by-side by editorial score, lab benchmarks, pricing, and user ratings.',
  path: '/compare',
  keywords: ['software comparison', 'Linear vs Jira', 'Cloudflare vs Vercel', 'tool matrix'],
});

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ tools?: string }>;
}) {
  const { tools } = await searchParams;
  const initialSlugs = tools
    ? tools
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : ['linear', 'jira', 'notion'];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Side-by-Side Comparison Matrix | Verdicta',
    url: buildCanonical('/compare'),
    description:
      'Interactive comparison of lab benchmarks, starting prices, and verified community ratings.',
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-sm text-light-on-surface-variant">
            <Link href="/" className="hover:text-light-primary">
              <span className="font-label text-label-md">Home</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-label text-label-md text-light-on-surface">Comparisons</span>
          </nav>

          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface">
            Side-by-Side Comparison Matrix
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
            Compare editorial lab scores, verified user ratings, pricing tiers, and performance benchmarks head-to-head.
          </p>
        </div>

        <CompareClient allReviews={PRODUCT_REVIEWS} initialSlugs={initialSlugs} />
      </main>
    </>
  );
}
