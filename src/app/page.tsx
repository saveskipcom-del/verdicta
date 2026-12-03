import Link from 'next/link';
import type { Metadata } from 'next';
import { TEARDOWN_SPOTLIGHTS } from '@/data/reviews';
import { getAllReviewsFromD1 } from '@/lib/d1';
import { buildPageMetadata, buildWebsiteJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { SearchBar } from '@/components/SearchBar';
import { HomeInteractiveSection } from '@/components/HomeInteractiveSection';
import { EditorialImage } from '@/components/EditorialImage';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Verdicta — Independent Reviews for Websites, SaaS & Web Products',
  description:
    'Independent lab-tested reviews, verified user ratings, and side-by-side comparisons for websites, SaaS tools, AI apps, and digital products.',
  path: '/',
  keywords: [
    'SaaS reviews',
    'web product reviews',
    'software benchmarks',
    'AI tools comparison',
    'web hosting benchmarks',
  ],
});

export default async function HomePage() {
  const reviews = await getAllReviewsFromD1();

  return (
    <>
      <JsonLd data={buildWebsiteJsonLd(reviews)} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl lg:gap-section">
        {/* Discovery Hero & Search */}
        <section aria-labelledby="hero-heading" className="flex flex-col gap-gutter-lg">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-end">
            <div className="lg:col-span-7 flex flex-col gap-gutter-md">
              <h1
                id="hero-heading"
                className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance"
              >
                Independent reviews for every tool on the web.
              </h1>
              <p className="font-body text-body-md lg:text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose text-pretty">
                Lab-tested benchmarks paired with 48,000+ verified user ratings across SaaS, AI apps, hosting, and websites.
              </p>
            </div>
            <div className="lg:col-span-5">
              <SearchBar products={reviews} />
            </div>
          </div>

          {/* Interactive Filter Chips + Magazine Split Hero */}
          <HomeInteractiveSection reviews={reviews} />
        </section>

        {/* Editorial & Visual Spotlight Grid */}
        <section id="comparisons" aria-labelledby="spotlight-heading" className="flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 id="spotlight-heading" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Deep-dive teardowns &amp; web benchmarks
            </h2>
            <Link href="/compare" className="text-light-primary dark:text-dark-primary hover:underline">
              <span className="font-label text-label-lg">Explore all teardowns</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {TEARDOWN_SPOTLIGHTS.map((card) => (
              <article
                key={card.slug}
                className="h-full flex flex-col justify-between gap-gutter-md p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest"
              >
                <div className="flex flex-col gap-gutter-md">
                  {card.isMethodologyCard ? (
                    <div className="w-full h-40 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md flex flex-col justify-between">
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Transparency Index
                      </span>
                      <div className="flex items-center gap-gutter-sm">
                        <span className="font-display text-display-lg-mobile lg:text-display-lg text-light-primary dark:text-dark-primary tabular-nums">
                          100%
                        </span>
                        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Ad-free
                        </span>
                      </div>
                      <span className="font-mono text-mono-sm text-light-secondary dark:text-dark-secondary">
                        Zero sponsored placements
                      </span>
                    </div>
                  ) : (
                    <EditorialImage
                      src={card.imageUrl || ''}
                      alt={card.imageAlt || card.title}
                      fallbackLabel={card.badge}
                      className="w-full h-40 object-cover rounded border border-light-outline-variant dark:border-dark-outline-variant"
                    />
                  )}

                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">{card.badge}</span>
                    <span
                      className={`font-mono text-mono-md tabular-nums ${
                        card.isMethodologyCard ? 'text-light-on-surface-variant dark:text-dark-on-surface-variant' : 'text-light-secondary dark:text-dark-secondary'
                      }`}
                    >
                      {card.score}
                    </span>
                  </div>

                  <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface text-balance">
                    {card.title}
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                    {card.summary}
                  </p>
                </div>

                <footer className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {card.readTime}
                  </span>
                  <Link href={card.href} className="text-light-primary dark:text-dark-primary hover:underline">
                    <span className="font-label text-label-lg">{card.ctaLabel}</span>
                  </Link>
                </footer>
              </article>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
