import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAllReviewsFromD1 } from '@/lib/d1';
import { buildComparisonJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { CompareClient } from '@/components/CompareClient';

export const dynamic = 'force-dynamic';

export const TOP_COMPARISON_PAIRS = [
  'linear-vs-jira',
  'cloudflare-pages-vs-vercel',
  'framer-sites-vs-webflow',
  'perplexity-pro-vs-claude',
  'cursor-vs-claude',
  'supabase-vs-vercel',
  'raycast-vs-linear',
  'ghost-vs-webflow',
];

function parsePair(pair: string): [string, string] | null {
  const parts = pair.split('-vs-');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  return [parts[0], parts[1]];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ pair: string }>;
}): Promise<Metadata> {
  const { pair } = await params;
  const parsed = parsePair(pair);
  if (!parsed) {
    return buildPageMetadata({
      title: 'Comparison Not Found',
      description: 'Requested product comparison was not found.',
      path: `/compare/${pair}`,
    });
  }
  const allReviews = await getAllReviewsFromD1();
  const a = allReviews.find((r) => r.slug === parsed[0]);
  const b = allReviews.find((r) => r.slug === parsed[1]);
  if (!a || !b) {
    return buildPageMetadata({
      title: 'Comparison Not Found',
      description: 'Requested product comparison was not found.',
      path: `/compare/${pair}`,
    });
  }

  return buildPageMetadata({
    title: `${a.name} vs ${b.name} (2026) — Benchmarks, Pricing & Verdict`,
    description: `Head-to-head comparison of ${a.name} (${a.editorialScore.toFixed(
      1
    )}/10) vs ${b.name} (${b.editorialScore.toFixed(
      1
    )}/10): lab benchmarks, starting prices (${a.startingPrice} vs ${b.startingPrice}), pros, trade-offs, and verified user ratings.`,
    path: `/compare/${pair}`,
    keywords: [
      `${a.name} vs ${b.name}`,
      `${b.name} vs ${a.name}`,
      `${a.name} alternatives`,
      `${b.name} alternatives`,
    ],
  });
}

export default async function ComparisonPairPage({
  params,
}: {
  params: Promise<{ pair: string }>;
}) {
  const { pair } = await params;
  const parsed = parsePair(pair);
  if (!parsed) notFound();

  const allReviews = await getAllReviewsFromD1();
  const a = allReviews.find((r) => r.slug === parsed[0]);
  const b = allReviews.find((r) => r.slug === parsed[1]);
  if (!a || !b) notFound();

  const winner = a.editorialScore >= b.editorialScore ? a : b;
  const faqs = [
    {
      question: `Which scored higher overall: ${a.name} or ${b.name}?`,
      answer: `${winner.name} leads in Verdicta's v4.2 benchmark with an editorial score of ${winner.editorialScore.toFixed(
        1
      )}/10 (${a.name}: ${a.editorialScore.toFixed(1)}/10 vs ${b.name}: ${b.editorialScore.toFixed(
        1
      )}/10).`,
    },
    {
      question: `How do ${a.name} and ${b.name} compare on pricing?`,
      answer: `${a.name} starts at ${a.startingPrice} (${
        a.hasFreeTier ? 'free tier included' : 'paid only'
      }), while ${b.name} starts at ${b.startingPrice} (${
        b.hasFreeTier ? 'free tier included' : 'paid only'
      }).`,
    },
  ];

  return (
    <>
      <JsonLd
        data={buildComparisonJsonLd({
          title: `${a.name} vs ${b.name} (2026 Comparison)`,
          description: `Side-by-side Verdicta lab comparison of ${a.name} and ${b.name}.`,
          path: `/compare/${pair}`,
          products: [a, b],
          faqs,
        })}
      />
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-gutter-sm text-light-on-surface-variant">
            <Link href="/" className="hover:text-light-primary">
              <span className="font-label text-label-md">Home</span>
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/compare" className="hover:text-light-primary">
              <span className="font-label text-label-md">Comparisons</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-label text-label-md text-light-on-surface">
              {a.name} vs {b.name}
            </span>
          </nav>

          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            {a.name} vs {b.name} (2026 Benchmark)
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
            Side-by-side comparison of {a.name} ({a.editorialScore.toFixed(1)}/10) and {b.name} (
            {b.editorialScore.toFixed(1)}/10) across lab latency, pricing tiers, and verified practitioner scores.
          </p>
        </div>

        <CompareClient allReviews={allReviews} initialSlugs={[a.slug, b.slug]} />

        <section aria-labelledby="cmp-faq-heading" className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
          <h2 id="cmp-faq-heading" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            Comparison FAQs
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {faqs.map((f) => (
              <div
                key={f.question}
                className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-xs"
              >
                <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  {f.question}
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {f.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
