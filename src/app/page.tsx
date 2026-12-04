import Link from 'next/link';
import type { Metadata } from 'next';
import { CATEGORIES, getReviewPublicUrl, type CategorySlug } from '@/data/reviews';
import {
  getAllProductSummariesFromD1,
  getRecentVerifiedUserReviewsFromD1,
} from '@/lib/d1';
import { buildPageMetadata, buildWebsiteJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { SearchBar } from '@/components/SearchBar';
import { HomeInteractiveSection } from '@/components/HomeInteractiveSection';
import { TrustStars } from '@/components/TrustStars';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Verdicta — Find Brands & Software You Can Actually Trust',
  description:
    'Real-time TrustScores, independent lab benchmarks, and verified practitioner reviews across SaaS, AI apps, web hosting, and design platforms.',
  path: '/',
  keywords: [
    'SaaS reviews',
    'web product reviews',
    'software benchmarks',
    'AI tools reviews',
    'web hosting benchmarks',
  ],
});

const CATEGORY_STYLE_MAP: Record<
  CategorySlug,
  { icon: string; boxBg: string; iconColor: string }
> = {
  saas: {
    icon: 'workspaces',
    boxBg: 'bg-blue-50 dark:bg-blue-950/50 border-blue-100 dark:border-blue-900',
    iconColor: 'text-light-primary dark:text-dark-primary',
  },
  ai: {
    icon: 'auto_awesome',
    boxBg: 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-100 dark:border-emerald-900',
    iconColor: 'text-light-secondary dark:text-dark-secondary',
  },
  hosting: {
    icon: 'dns',
    boxBg: 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-100 dark:border-indigo-900',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
  },
  design: {
    icon: 'palette',
    boxBg: 'bg-amber-50 dark:bg-amber-950/50 border-amber-100 dark:border-amber-900',
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
};

export default async function HomePage() {
  const [reviews, recentUserReviews] = await Promise.all([
    getAllProductSummariesFromD1(),
    getRecentVerifiedUserReviewsFromD1(3),
  ]);

  const totalUserReviewsCount = reviews.reduce((sum, r) => sum + (r.userReviewCount || 0), 0);
  const heroFeatured =
    reviews.find((r) => r.slug === 'linear') || reviews[0];

  const categoryStats = CATEGORIES.map((cat) => {
    const items = reviews.filter((r) => r.category === cat.slug);
    const avg =
      items.length > 0
        ? items.reduce((sum, r) => sum + r.userRating, 0) / items.length
        : 4.7;
    return {
      ...cat,
      count: items.length,
      avgRating: avg,
      style: CATEGORY_STYLE_MAP[cat.slug],
    };
  });

  return (
    <>
      <JsonLd data={buildWebsiteJsonLd(reviews)} />

      <div className="hero-ambient border-b border-light-outline-variant/60 dark:border-dark-outline-variant">
        {/* Split Discovery Hero */}
        <section
          aria-labelledby="hero-heading"
          className="max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
        >
          {/* Left Hero Column */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container border border-emerald-200 dark:border-emerald-800 text-light-on-secondary-container dark:text-dark-on-secondary-container">
              <span className="w-2 h-2 rounded-full bg-light-secondary" aria-hidden="true" />
              <span className="font-label text-label-sm">
                {totalUserReviewsCount.toLocaleString()}+ verified reviews &amp; lab benchmarks
              </span>
            </div>

            <h1
              id="hero-heading"
              className="font-display text-[36px] sm:text-[48px] lg:text-[56px] leading-[1.07] tracking-tight font-extrabold text-light-on-surface dark:text-dark-on-surface text-balance"
            >
              Find brands you can actually trust.
            </h1>

            <p className="font-body text-body-md lg:text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xl text-pretty">
              Real-time TrustScores, editorial lab benchmarks, and verified practitioner reviews across {reviews.length} software tools, AI apps, and web platforms.
            </p>

            <div className="max-w-xl pt-1">
              <SearchBar
                products={reviews}
                placeholder="Search a company, domain, or category (e.g. Linear, Cloudflare)"
              />
            </div>
          </div>

          {/* Right Floating Featured TrustCard */}
          {heroFeatured && (
            <div className="lg:col-span-5">
              <Link
                href={getReviewPublicUrl(heroFeatured)}
                className="block rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-hero p-6 hover:border-light-primary transition-all duration-state-change"
              >
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-light-outline-variant/70 dark:border-dark-outline-variant">
                  <span className="px-2.5 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Top Rated · {heroFeatured.categoryLabel}
                  </span>
                  <span className="font-mono text-mono-sm text-light-outline dark:text-dark-outline">
                    {heroFeatured.websiteDomain}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 py-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex items-center justify-center w-12 h-12 rounded-md bg-light-primary text-white font-headline font-bold text-xl shadow-sm shrink-0">
                      {heroFeatured.name.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="font-headline text-headline-sm font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                        {heroFeatured.name}
                      </div>
                      <div className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {heroFeatured.userReviewCount.toLocaleString()} verified reviews
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-display text-[36px] leading-none font-bold text-light-secondary dark:text-dark-secondary tabular-nums">
                      {heroFeatured.userRating.toFixed(1)}
                    </div>
                    <div className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                      Trust Score
                    </div>
                  </div>
                </div>

                {/* Distribution Snapshot */}
                <div className="flex flex-col gap-1.5 py-3 border-y border-light-outline-variant/70 dark:border-dark-outline-variant">
                  {[
                    { label: '5★', pct: 84 },
                    { label: '4★', pct: 11 },
                    { label: '3★', pct: 3 },
                    { label: '2★', pct: 1 },
                    { label: '1★', pct: 1 },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center gap-2.5 text-[11px] font-mono">
                      <span className="w-6 text-light-on-surface-variant">{row.label}</span>
                      <div className="flex-1 h-2 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container overflow-hidden">
                        <div
                          className="h-full rounded-full bg-light-secondary"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-light-on-surface-variant tabular-nums">
                        {row.pct}%
                      </span>
                    </div>
                  ))}
                </div>

                {/* Editorial & AI Sentiment Digest */}
                <div className="mt-4 p-3.5 rounded-md bg-light-surface-variant/80 dark:bg-dark-surface-container border border-light-primary/15 flex flex-col gap-1">
                  <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary dark:text-dark-primary">
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      auto_awesome
                    </span>
                    Editorial &amp; Sentiment Digest
                  </span>
                  <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface line-clamp-2">
                    {heroFeatured.editorialVerdict}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div className="p-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container">
                    <div className="font-mono text-label-lg font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {heroFeatured.editorialScore.toFixed(1)} / 10
                    </div>
                    <div className="font-label text-label-sm text-light-on-surface-variant">
                      Lab Benchmark
                    </div>
                  </div>
                  <div className="p-3 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container">
                    <div className="font-mono text-label-lg font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                      {heroFeatured.startingPrice}
                    </div>
                    <div className="font-label text-label-sm text-light-on-surface-variant">
                      Starting Tier
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          )}
        </section>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-10 lg:py-14 flex flex-col gap-14">
        {/* Explore Sectors */}
        <section id="categories" aria-labelledby="sectors-heading" className="flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-end justify-between gap-gutter-sm">
            <div>
              <h2
                id="sectors-heading"
                className="font-headline text-headline-md lg:text-[26px] tracking-tight text-light-on-surface dark:text-dark-on-surface"
              >
                Explore sectors
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                Select a sector to browse verified benchmarks and community TrustScores.
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {reviews.length} indexed profiles
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            {categoryStats.map((cat) => (
              <Link
                key={cat.slug}
                href={`/categories/${cat.slug}`}
                className="group p-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card hover:border-light-primary hover:shadow-hero transition-all duration-state-change flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border ${cat.style.boxBg} ${cat.style.iconColor}`}
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      {cat.style.icon}
                    </span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-mono text-[11px] font-semibold tabular-nums">
                    Avg {cat.avgRating.toFixed(1)} ★
                  </span>
                </div>

                <div>
                  <h3 className="font-headline text-headline-sm font-semibold text-light-on-surface dark:text-dark-on-surface group-hover:text-light-primary transition-colors">
                    {cat.name}
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                    {cat.count} verified profiles
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Interactive Trust Index Brand Grid */}
        <HomeInteractiveSection reviews={reviews} />

        {/* Recent Verified Reviews Live Stream */}
        <section aria-labelledby="recent-reviews-heading" className="flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-light-secondary" aria-hidden="true" />
              <h2
                id="recent-reviews-heading"
                className="font-headline text-headline-md lg:text-[26px] tracking-tight text-light-on-surface dark:text-dark-on-surface"
              >
                Recent verified reviews
              </h2>
            </div>
            <Link href="/submit?mode=review" className="font-label text-label-md text-light-primary hover:underline">
              Write a review →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            {recentUserReviews.map((ur) => {
              const targetUrl = getReviewPublicUrl({
                slug: ur.productSlug,
                websiteDomain: ur.websiteDomain || undefined,
              });
              return (
                <article
                  key={ur.id}
                  className="p-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container font-label font-semibold text-light-primary shrink-0">
                          {ur.author.slice(0, 1).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate">
                            {ur.author}
                          </div>
                          <a
                            href={targetUrl}
                            className="font-body text-[12px] text-light-primary hover:underline truncate block"
                          >
                            {ur.productName} · {ur.role}
                          </a>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-mono text-[11px] font-semibold shrink-0">
                        {ur.rating.toFixed(1)} ★
                      </span>
                    </div>

                    {ur.title && (
                      <h3 className="font-headline text-label-lg text-light-on-surface dark:text-dark-on-surface line-clamp-1">
                        {ur.title}
                      </h3>
                    )}

                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-3 text-pretty">
                      {ur.comment}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant/80 dark:border-dark-outline-variant text-[12px] text-light-on-surface-variant">
                    <span className="inline-flex items-center gap-1.5">
                      <TrustStars rating={ur.rating} size="xs" />
                      <span>{ur.verified ? 'Verified' : 'Community'}</span>
                    </span>
                    <a
                      href={`${targetUrl}#${ur.id}`}
                      className="font-label text-label-sm text-light-primary hover:underline"
                    >
                      Helpful ({ur.helpfulCount ?? 0})
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 3 Trust Pillars */}
        <section aria-label="Verification Standards" className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          <div className="p-6 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card flex flex-col gap-2.5">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-100 dark:border-emerald-900 text-light-secondary">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                verified_user
              </span>
            </span>
            <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Benchmark &amp; CAPTCHA-backed
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Every review submission is protected by Google reCAPTCHA v2, D1 rate limits, and real practitioner experience dates.
            </p>
          </div>

          <div className="p-6 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card flex flex-col gap-2.5">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-100 dark:border-blue-900 text-light-primary">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                shield
              </span>
            </span>
            <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Zero pay-to-remove
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Companies cannot pay to hide critical feedback. Claimed owners can verify via DNS TXT and post public responses transparently.
            </p>
          </div>

          <div className="p-6 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card flex flex-col gap-2.5">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-100 dark:border-amber-900 text-amber-600">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                schedule
              </span>
            </span>
            <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Direct wildcard TrustBadges
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Every indexed site has a dedicated wildcard subdomain profile and an embeddable live SVG TrustScore widget.
            </p>
          </div>
        </section>

        {/* Full-Width Cobalt Blue Conversion CTA Banner */}
        <section
          aria-label="Claim Company Profile"
          className="rounded-lg bg-gradient-to-r from-[#1E3FBA] to-[#264EEB] text-white p-7 sm:p-10 shadow-hero flex flex-col md:flex-row md:items-center justify-between gap-6"
        >
          <div className="flex flex-col gap-2 max-w-xl">
            <h2 className="font-display text-headline-lg-mobile lg:text-[32px] lg:leading-[1.15] font-bold text-balance">
              Turn verified customer trust into conversion.
            </h2>
            <p className="font-body text-body-md text-blue-100 text-pretty">
              Claim your Verdicta company profile via DNS verification to post official responses and embed live TrustScore badges on your website.
            </p>
          </div>
          <Link
            href="/claim"
            className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-white text-[#1E3FBA] hover:bg-blue-50 font-label text-label-lg font-semibold shadow-sm shrink-0 transition-colors"
          >
            Claim company profile
          </Link>
        </section>
      </main>
    </>
  );
}
