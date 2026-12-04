import Link from 'next/link';
import type { Metadata } from 'next';
import { CATEGORIES, getReviewPublicUrl, type CategorySlug } from '@/data/reviews';
import { getAllProductSummariesFromD1 } from '@/lib/d1';
import { buildDirectoryJsonLd, buildPageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { SearchBar } from '@/components/SearchBar';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Browse Software & Website Categories',
  description:
    'Explore software, AI, cloud hosting, and design categories with top-ranked profiles and verified customer TrustScores.',
  path: '/categories',
  keywords: ['software categories', 'SaaS sectors', 'AI tools category', 'web hosting index'],
});

const CATEGORY_CARDS_STYLE: Record<
  CategorySlug,
  { icon: string; badgeClass: string; highlight: string }
> = {
  saas: {
    icon: 'workspaces',
    badgeClass: 'bg-blue-50 dark:bg-blue-950/60 border-blue-100 dark:border-blue-900 text-light-primary',
    highlight: 'Project Management, CRM & Team Ops',
  },
  ai: {
    icon: 'auto_awesome',
    badgeClass: 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-100 dark:border-emerald-900 text-light-secondary',
    highlight: 'AI Assistants, Code Copilots & Search',
  },
  hosting: {
    icon: 'dns',
    badgeClass: 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-100 dark:border-indigo-900 text-indigo-600 dark:text-indigo-400',
    highlight: 'Edge Compute, Domains & Cloud Platforms',
  },
  design: {
    icon: 'palette',
    badgeClass: 'bg-amber-50 dark:bg-amber-950/60 border-amber-100 dark:border-amber-900 text-amber-600 dark:text-amber-400',
    highlight: 'UI Prototyping, Brand & Media Creation',
  },
};

export default async function CategoriesPage() {
  const reviews = await getAllProductSummariesFromD1();

  const sectorCards = CATEGORIES.map((cat) => {
    const items = reviews
      .filter((r) => r.category === cat.slug)
      .sort((a, b) => b.userRating - a.userRating || b.editorialScore - a.editorialScore);
    const totalSectorReviews = items.reduce((sum, r) => sum + (r.userReviewCount || 0), 0);
    const avgRating =
      items.length > 0
        ? items.reduce((sum, r) => sum + r.userRating, 0) / items.length
        : 4.7;
    return {
      ...cat,
      items,
      topThree: items.slice(0, 3),
      totalSectorReviews,
      avgRating,
      style: CATEGORY_CARDS_STYLE[cat.slug],
    };
  });

  const freeTierCount = reviews.filter((r) => r.hasFreeTier).length;
  const ossCount = reviews.filter((r) => r.isOpenSource).length;
  const claimedCount = reviews.filter((r) => r.claimed).length;

  return (
    <>
      <JsonLd
        data={buildDirectoryJsonLd({
          title: 'Categories & Industries | Verdicta',
          description:
            'Browse software and website sectors on Verdicta by average TrustScore and top-ranked profiles.',
          path: '/categories',
          reviews,
        })}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-xl">
        {/* Sector Hub Hero */}
        <section className="p-gutter-lg lg:p-8 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-lg">
          <div className="flex flex-col gap-2 max-w-2xl">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-gutter-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              <Link href="/" className="hover:text-light-primary">
                <span className="font-label text-label-md">Home</span>
              </Link>
              <span aria-hidden="true">/</span>
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Categories
              </span>
            </nav>

            <h1 className="font-display text-headline-lg-mobile lg:text-[38px] lg:leading-[1.12] tracking-tight font-bold text-light-on-surface dark:text-dark-on-surface">
              Explore Sectors &amp; Category Leaders
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Jump directly into a software sector to see top-rated platforms, average TrustScores, and community-verified benchmarks. Need side-by-side filters?{' '}
              <Link href="/reviews" className="text-light-primary hover:underline font-medium">
                Open the full Reviews Directory →
              </Link>
            </p>
          </div>

          <div className="w-full lg:max-w-sm shrink-0">
            <SearchBar
              products={reviews}
              showTrending={false}
              placeholder="Jump to a tool or domain..."
            />
          </div>
        </section>

        {/* 2x2 Rich Sector Directory Cards */}
        <section aria-label="Category Directory Grid" className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          {sectorCards.map((sec) => (
            <article
              key={sec.slug}
              className="p-6 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card flex flex-col justify-between gap-5"
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center justify-center w-12 h-12 rounded-xl border shrink-0 ${sec.style.badgeClass}`}
                    >
                      <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                        {sec.style.icon}
                      </span>
                    </span>
                    <div>
                      <span className="font-mono text-[11px] text-light-on-surface-variant uppercase">
                        {sec.style.highlight}
                      </span>
                      <h2 className="font-headline text-headline-md font-bold text-light-on-surface dark:text-dark-on-surface">
                        <Link href={`/categories/${sec.slug}`} className="hover:text-light-primary">
                          {sec.name}
                        </Link>
                      </h2>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-mono text-label-sm font-semibold shrink-0">
                    Avg {sec.avgRating.toFixed(1)} ★
                  </span>
                </div>

                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {sec.description}
                </p>

                {/* Top 3 Profiles in this Category */}
                <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant/70 dark:border-dark-outline-variant">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Top Rated in {sec.shortName}
                  </span>
                  {sec.topThree.map((item, idx) => (
                    <a
                      key={item.slug}
                      href={getReviewPublicUrl(item)}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-light-outline-variant/80 dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container hover:border-light-primary transition-colors group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-[11px] text-light-outline w-4">
                          #{idx + 1}
                        </span>
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-light-surface-variant text-light-primary font-headline font-bold text-xs shrink-0">
                          {item.name.slice(0, 1).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <div className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface group-hover:text-light-primary truncate">
                            {item.name}
                          </div>
                          <div className="font-mono text-[11px] text-light-on-surface-variant truncate">
                            {item.websiteDomain}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-[12px] font-semibold text-light-secondary tabular-nums shrink-0">
                        {item.userRating.toFixed(1)} ★ ({item.userReviewCount.toLocaleString()})
                      </span>
                    </a>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant/80 dark:border-dark-outline-variant">
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {sec.items.length} profiles · {sec.totalSectorReviews.toLocaleString()} reviews
                </span>
                <Link
                  href={`/categories/${sec.slug}`}
                  className="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:underline"
                >
                  <span>Browse all {sec.shortName}</span>
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </Link>
              </div>
            </article>
          ))}
        </section>

        {/* Bottom Snapshot Stats / Jump Links */}
        <section
          aria-label="Collection Highlights"
          className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md"
        >
          <Link
            href="/reviews"
            className="p-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card hover:border-light-primary flex items-center justify-between gap-3"
          >
            <div>
              <div className="font-headline text-headline-sm font-bold text-light-primary tabular-nums">
                {freeTierCount}
              </div>
              <div className="font-body text-body-sm text-light-on-surface-variant">
                Tools with Verified Free Tier →
              </div>
            </div>
            <span className="material-symbols-outlined text-[24px] text-light-primary" aria-hidden="true">
              redeem
            </span>
          </Link>

          <Link
            href="/reviews"
            className="p-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card hover:border-light-primary flex items-center justify-between gap-3"
          >
            <div>
              <div className="font-headline text-headline-sm font-bold text-light-secondary tabular-nums">
                {ossCount}
              </div>
              <div className="font-body text-body-sm text-light-on-surface-variant">
                Open-Source Software Reviews →
              </div>
            </div>
            <span className="material-symbols-outlined text-[24px] text-light-secondary" aria-hidden="true">
              code
            </span>
          </Link>

          <Link
            href="/claim"
            className="p-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card hover:border-light-primary flex items-center justify-between gap-3"
          >
            <div>
              <div className="font-headline text-headline-sm font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {claimedCount}
              </div>
              <div className="font-body text-body-sm text-light-on-surface-variant">
                Claimed Company Profiles →
              </div>
            </div>
            <span className="material-symbols-outlined text-[24px] text-light-primary" aria-hidden="true">
              verified
            </span>
          </Link>
        </section>
      </main>
    </>
  );
}
