import Link from 'next/link';
import type { Metadata } from 'next';
import { CATEGORIES } from '@/data/reviews';
import { getAllProductSummariesFromD1 } from '@/lib/d1';
import { buildEditorialPageJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'About Us — Independent Software & Website Trust Index',
  description:
    'Learn how Verdicta combines reproducible technical benchmarking, account-authenticated community reviews, and zero pay-to-remove transparency.',
  path: '/about',
});

export default async function AboutPage() {
  const products = await getAllProductSummariesFromD1();
  const totalUserRatings = products.reduce((sum, p) => sum + p.userReviewCount, 0);

  const jsonLd = buildEditorialPageJsonLd({
    name: 'About Verdicta',
    description:
      'Independent software, AI, cloud hosting, fintech, and e-commerce review portal anchored on transparent lab testing and verified community feedback.',
    path: '/about',
    breadcrumbName: 'About Us',
    pageType: 'AboutPage',
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <main className="flex-1 max-w-5xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
        <header className="flex flex-col gap-gutter-sm">
          <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-sm text-light-on-surface-variant">
            <Link href="/" className="hover:text-light-primary">
              <span className="font-label text-label-md">Home</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              About Us
            </span>
          </nav>

          <span className="inline-flex w-fit items-center gap-1.5 px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono text-[11px] font-semibold">
            Zero Sponsored Placements · 100% Independent
          </span>

          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            Built to measure software trust without pay-to-play bias
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-3xl">
            Verdicta is an open trust index pairing hands-on engineering benchmarks with verified buyer and practitioner reviews across every modern SaaS, AI, hosting, commerce, security, and fintech platform.
          </p>
        </header>

        {/* Live Platform Metrics */}
        <section aria-label="Platform Statistics" className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
          <div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card">
            <span className="font-mono text-mono-sm text-light-on-surface-variant uppercase block">
              Indexed Profiles
            </span>
            <span className="font-display text-[32px] font-bold text-light-primary dark:text-dark-primary tabular-nums">
              {products.length.toLocaleString()}
            </span>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
              Each profile hosts a canonical subdomain directory &amp; live scorecard.
            </p>
          </div>
          <div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card">
            <span className="font-mono text-mono-sm text-light-on-surface-variant uppercase block">
              Aggregated User Ratings
            </span>
            <span className="font-display text-[32px] font-bold text-light-secondary dark:text-dark-secondary tabular-nums">
              {totalUserRatings.toLocaleString()}+
            </span>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
              Account-verified community scores protected by reCAPTCHA v2 anti-bot checks.
            </p>
          </div>
          <div className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card">
            <span className="font-mono text-mono-sm text-light-on-surface-variant uppercase block">
              Covered Sectors
            </span>
            <span className="font-display text-[32px] font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {CATEGORIES.length}
            </span>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
              From SaaS &amp; AI copilot workflows to Fintech, Security, and Developer APIs.
            </p>
          </div>
        </section>

        {/* Core Trust Pillars */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <article className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-2">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              1. Dual-Layer Verification (Lab + Community)
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Every listed tool shows two distinct trust signals side by side: an Editorial Score (0–10) measured on our{' '}
              <Link href="/methodology" className="text-light-primary hover:underline">
                Methodology v4.2
              </Link>{' '}
              rubric, and a real-time Community TrustScore (1–5 stars) submitted by signed-in practitioners.
            </p>
          </article>

          <article className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-2">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              2. Strict Zero Pay-to-Remove Guarantee
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Vendors cannot purchase higher scores, suppress negative community feedback, or pay to delist their profile. Instead, claimed business owners receive free public reply rights via{' '}
              <Link href="/claim" className="text-light-primary hover:underline">
                DNS TXT verification
              </Link>
              .
            </p>
          </article>

          <article className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-2">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              3. Account &amp; Anti-Abuse Accountability
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Anonymous throwaway spam is blocked: reviewers must register a Verdicta account and pass Google reCAPTCHA v2 verification, ensuring honest reviewers retain full control to edit or remove their reviews inside{' '}
              <Link href="/my-reviews" className="text-light-primary hover:underline">
                My Reviews
              </Link>
              .
            </p>
          </article>

          <article className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-2">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              4. Open Edge Architecture
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Verdicta runs natively on global Cloudflare Workers &amp; D1 with instant live{' '}
              <Link href="/reviews" className="text-light-primary hover:underline">
                Trust Index queries
              </Link>{' '}
              and machine-readable feeds (<code className="font-mono text-mono-sm">/llms.txt</code>,{' '}
              <code className="font-mono text-mono-sm">/rss.xml</code>).
            </p>
          </article>
        </section>

        <section className="p-gutter-lg rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-md">Ready to contribute or verify your company?</h2>
            <p className="font-body text-body-sm opacity-90">
              Share first-hand software feedback or claim your official company workspace in under 2 minutes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/submit?mode=review"
              className="px-4 py-2.5 rounded-lg bg-white text-light-primary font-label text-label-md hover:bg-blue-50"
            >
              Write a review
            </Link>
            <Link
              href="/contact"
              className="px-4 py-2.5 rounded-lg border border-white/40 text-white font-label text-label-md hover:bg-white/10"
            >
              Contact team
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
