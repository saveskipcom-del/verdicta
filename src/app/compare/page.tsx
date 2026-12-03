import Link from 'next/link';
import type { Metadata } from 'next';
import { getAllReviewsFromD1 } from '@/lib/d1';
import { buildComparisonJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { CompareClient } from '@/components/CompareClient';
import { TOP_COMPARISON_PAIRS } from '@/app/compare/[pair]/page';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ tools?: string }>;
}): Promise<Metadata> {
  const { tools } = await searchParams;
  if (tools) {
    const allReviews = await getAllReviewsFromD1();
    const matched = tools
      .split(',')
      .map((s) => allReviews.find((r) => r.slug === s.trim()))
      .filter((r): r is NonNullable<typeof r> => Boolean(r));
    if (matched.length >= 2) {
      const names = matched.map((m) => m.name).join(' vs ');
      return buildPageMetadata({
        title: `${names} — Side-by-Side Comparison Matrix`,
        description: `Compare ${names} by editorial score, lab benchmarks, pricing tiers, and verified user ratings.`,
        path: `/compare`,
        noindex: true, // canonicalize interactive query permutations to /compare & /compare/[pair]
      });
    }
  }

  return buildPageMetadata({
    title: 'Side-by-Side Tool & Website Comparison Matrix',
    description:
      'Compare up to 3 websites, SaaS apps, AI tools, or hosting platforms side-by-side by editorial score, lab benchmarks, pricing, and user ratings.',
    path: '/compare',
    keywords: ['software comparison', 'Linear vs Jira', 'Cloudflare vs Vercel', 'tool matrix'],
  });
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ tools?: string }>;
}) {
  const { tools } = await searchParams;
  const allReviews = await getAllReviewsFromD1();
  const initialSlugs = tools
    ? tools
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : ['linear', 'jira', 'notion'];

  const selectedProducts = initialSlugs
    .map((slug) => allReviews.find((r) => r.slug === slug))
    .filter((r): r is NonNullable<typeof r> => Boolean(r));

  return (
    <>
      <JsonLd
        data={buildComparisonJsonLd({
          title: 'Side-by-Side Comparison Matrix | Verdicta',
          description:
            'Interactive comparison of lab benchmarks, starting prices, and verified community ratings.',
          path: '/compare',
          products: selectedProducts.length > 0 ? selectedProducts : allReviews.slice(0, 3),
        })}
      />
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-sm text-light-on-surface-variant">
            <Link href="/" className="hover:text-light-primary">
              <span className="font-label text-label-md">Home</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-label text-label-md text-light-on-surface">Comparisons</span>
          </nav>

          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Side-by-Side Comparison Matrix
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
            Compare editorial lab scores, verified user ratings, pricing tiers, and performance benchmarks head-to-head.
          </p>
        </div>

        <CompareClient allReviews={allReviews} initialSlugs={initialSlugs} />

        {/* Crawlable Canonical Head-to-Head Matchup Links */}
        <section aria-labelledby="canonical-matchups" className="pt-gutter-lg border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-md">
          <h2 id="canonical-matchups" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Featured Head-to-Head Reports
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
            {TOP_COMPARISON_PAIRS.map((pair) => {
              const [aSlug, bSlug] = pair.split('-vs-');
              const a = allReviews.find((r) => r.slug === aSlug);
              const b = allReviews.find((r) => r.slug === bSlug);
              if (!a || !b) return null;
              return (
                <Link
                  key={pair}
                  href={`/compare/${pair}`}
                  className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest hover:border-light-primary transition-colors flex items-center justify-between gap-2"
                >
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    {a.name} vs {b.name}
                  </span>
                  <span className="material-symbols-outlined text-[16px] text-light-primary" aria-hidden="true">
                    arrow_forward
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </main>
    </>
  );
}
