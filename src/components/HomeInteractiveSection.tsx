'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CATEGORIES, getReviewPublicUrl, type CategorySlug, type ProductReview } from '@/data/reviews';
import { TrustStars } from '@/components/TrustStars';
import { PaginationBar } from '@/components/PaginationBar';
import { HomePersonalizedBand } from '@/components/HomePersonalizedBand';
import { paginateItems } from '@/lib/pagination';
import {
  ENGAGEMENT_EVENT_NAME,
  rankProfilesForVisitor,
  readTasteGraph,
  recordCategoryInterest,
  toggleBookmarkLocal,
  toggleCompareLocal,
  type TasteGraphState,
} from '@/lib/engagement';

interface HomeInteractiveSectionProps {
  reviews: ProductReview[];
  initialTrendingScores?: Record<string, number>;
}

type FeedTab = 'for-you' | 'trending' | 'top-rated' | 'new-verdicts' | 'saved';

export function HomeInteractiveSection({
  reviews,
  initialTrendingScores,
}: HomeInteractiveSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategorySlug | 'all'>('all');
  const [feedTab, setFeedTab] = useState<FeedTab>('for-you');
  const [page, setPage] = useState(1);
  const [taste, setTaste] = useState<TasteGraphState>(() => readTasteGraph());

  useEffect(() => {
    const sync = () => setTaste(readTasteGraph());
    sync();
    window.addEventListener(ENGAGEMENT_EVENT_NAME, sync);
    return () => window.removeEventListener(ENGAGEMENT_EVENT_NAME, sync);
  }, []);

  const bookmarkSet = useMemo(() => new Set(taste.bookmarks), [taste.bookmarks]);
  const compareSet = useMemo(() => new Set(taste.compareSlugs), [taste.compareSlugs]);

  const rankedAndFiltered = useMemo(() => {
    const base = reviews.filter((r) =>
      selectedCategory === 'all' ? true : r.category === selectedCategory
    );

    if (feedTab === 'saved') {
      return base
        .filter((r) => bookmarkSet.has(r.slug))
        .map((r) => ({ ...r, _matchReason: 'Saved to your shortlist' }));
    }

    if (feedTab === 'trending') {
      const scores = initialTrendingScores || {};
      return [...base]
        .sort(
          (a, b) =>
            (scores[b.slug] || 0) - (scores[a.slug] || 0) ||
            b.userReviewCount - a.userReviewCount ||
            b.editorialScore - a.editorialScore
        )
        .map((r) => ({
          ...r,
          _matchReason: (scores[r.slug] || 0) > 0 ? 'Rising this week' : undefined,
        }));
    }

    if (feedTab === 'top-rated') {
      return [...base]
        .sort(
          (a, b) =>
            b.editorialScore - a.editorialScore ||
            (b.userReviewCount > 0 ? b.userRating : 0) -
              (a.userReviewCount > 0 ? a.userRating : 0)
        )
        .map((r) => ({ ...r, _matchReason: undefined }));
    }

    if (feedTab === 'new-verdicts') {
      return [...base]
        .sort((a, b) => b.updatedIso.localeCompare(a.updatedIso) || b.editorialScore - a.editorialScore)
        .map((r) => ({
          ...r,
          _matchReason: r.userReviewCount === 0 ? 'Fresh First Verdict' : `Updated ${r.updatedAt}`,
        }));
    }

    // Default 'for-you': personalized hybrid ranking when taste signals exist, editorial+trust blend on cold start
    return rankProfilesForVisitor(base, taste, {
      trendingScores: initialTrendingScores,
    });
  }, [reviews, selectedCategory, feedTab, taste, bookmarkSet, initialTrendingScores]);

  const pagination = useMemo(() => paginateItems(rankedAndFiltered, page, 8), [rankedAndFiltered, page]);
  const filteredReviews = pagination.items;

  function handleBookmark(e: React.MouseEvent, item: ProductReview) {
    e.preventDefault();
    e.stopPropagation();
    toggleBookmarkLocal(item.slug, item.category);
    fetch('/api/bookmarks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: item.slug }),
    }).catch(() => {});
  }

  function handleCompare(e: React.MouseEvent, item: ProductReview) {
    e.preventDefault();
    e.stopPropagation();
    const { pinned } = toggleCompareLocal(item.slug);
    if (pinned) {
      fetch('/api/engagement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'compare', slug: item.slug }),
      }).catch(() => {});
    }
  }

  return (
    <div className="flex flex-col gap-10">
      {/* Adaptive 4-State Engagement Band */}
      <HomePersonalizedBand
        reviews={reviews}
        initialTrendingScores={initialTrendingScores}
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          setFeedTab('for-you');
          setPage(1);
        }}
      />

      <section id="trust-index" aria-labelledby="trust-index-heading" className="flex flex-col gap-gutter-lg">
        {/* Header + Feed Mode Tabs */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-1">
              <h2
                id="trust-index-heading"
                className="font-headline text-headline-md lg:text-[26px] tracking-tight text-light-on-surface"
              >
                Verdicta Trust Index
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Real-time verified ratings, First Verdict benchmarks, 1-click shortlist saving, and side-by-side comparison.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Trust Index feed modes"
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border border-light-outline-variant bg-light-surface-container-low self-start md:self-auto"
            >
              {(
                [
                  { id: 'for-you', label: 'For You', icon: 'auto_awesome' },
                  { id: 'trending', label: 'Trending', icon: 'trending_up' },
                  { id: 'top-rated', label: 'Top Rated', icon: 'verified' },
                  { id: 'new-verdicts', label: 'New Verdicts', icon: 'bolt' },
                  { id: 'saved', label: `Saved (${taste.bookmarks.length})`, icon: 'bookmark' },
                ] as const
              ).map((tab) => {
                const active = feedTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setFeedTab(tab.id);
                      setPage(1);
                    }}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-label text-label-sm transition-colors ${
                      active
                        ? 'bg-light-surface-container-lowest text-light-primary shadow-sm border border-light-outline-variant/60'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      {tab.icon}
                    </span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Filter Pills */}
          <div
            id="categories-filter"
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
            role="group"
            aria-label="Filter Trust Index by category"
          >
            <button
              type="button"
              aria-pressed={selectedCategory === 'all'}
              onClick={() => {
                setSelectedCategory('all');
                setPage(1);
              }}
              className={`shrink-0 px-3.5 py-1.5 rounded-full border font-label text-label-sm transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-light-primary text-light-on-primary border-light-primary shadow-sm'
                  : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:border-light-primary hover:text-light-primary'
              }`}
            >
              All ({reviews.length})
            </button>

            {CATEGORIES.filter((cat) => reviews.some((r) => r.category === cat.slug)).map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setSelectedCategory(cat.slug);
                    recordCategoryInterest(cat.slug, 1.5);
                    setPage(1);
                  }}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full border font-label text-label-sm transition-colors ${
                    active
                      ? 'bg-light-primary text-light-on-primary border-light-primary shadow-sm'
                      : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:border-light-primary hover:text-light-primary'
                  }`}
                >
                  {cat.shortName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Empty Saved State */}
        {filteredReviews.length === 0 ? (
          <div className="p-gutter-xl rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-lowest text-center flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-[28px] text-light-primary" aria-hidden="true">
              bookmark
            </span>
            <h3 className="font-headline text-headline-sm text-light-on-surface">
              {feedTab === 'saved' ? 'Your shortlist is empty' : 'No matching profiles found'}
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant max-w-md">
              {feedTab === 'saved'
                ? 'Tap the bookmark icon on any profile card to save it to your shortlist across verdicta.org and all profile pages.'
                : 'Reset category filter or explore another feed tab.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setFeedTab('for-you');
                setSelectedCategory('all');
                setPage(1);
              }}
              className="mt-2 px-4 py-2 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm"
            >
              Explore For You Feed
            </button>
          </div>
        ) : (
          /* 4-Column Crisp White Brand Card Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            {filteredReviews.map((item) => {
              const initial = item.name.slice(0, 1).toUpperCase();
              const isSaved = bookmarkSet.has(item.slug);
              const isComparing = compareSet.has(item.slug);

              return (
                <div
                  key={item.slug}
                  className="group flex flex-col justify-between gap-gutter-md p-5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-card hover:border-light-primary hover:shadow-hero transition-all duration-state-change"
                >
                  <Link href={getReviewPublicUrl(item)} className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface-variant text-light-primary font-headline font-bold text-base shrink-0 border border-light-primary/15">
                          {initial}
                        </span>
                        <div className="flex flex-col min-w-0">
                          <h3 className="font-headline text-label-lg font-semibold text-light-on-surface group-hover:text-light-primary truncate">
                            {item.name}
                          </h3>
                          <span className="font-mono text-[11px] text-light-on-surface-variant truncate">
                            {item.websiteDomain}
                          </span>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono text-label-sm font-semibold tabular-nums shrink-0">
                        {item.userReviewCount > 0 ? `${item.userRating.toFixed(1)} ★` : `${item.editorialScore.toFixed(1)}/10`}
                      </span>
                    </div>

                    {item._matchReason && (
                      <span className="self-start px-2 py-0.5 rounded bg-light-surface-variant text-light-primary font-mono text-[10px]">
                        {item._matchReason}
                      </span>
                    )}

                    <p className="font-body text-body-sm text-light-on-surface-variant line-clamp-2 text-pretty">
                      {item.summary}
                    </p>
                  </Link>

                  <div className="flex flex-col gap-2.5 pt-3 border-t border-light-outline-variant/80">
                    <div className="flex items-center justify-between text-light-on-surface-variant">
                      <div className="flex items-center gap-1.5">
                        {item.userReviewCount > 0 ? (
                          <>
                            <TrustStars rating={item.userRating} size="xs" />
                            <span className="font-mono text-[11px] tabular-nums">
                              ({item.userReviewCount.toLocaleString()})
                            </span>
                          </>
                        ) : (
                          <span className="font-mono text-[11px] text-light-on-surface-variant">
                            First Verdict
                          </span>
                        )}
                      </div>
                      <Link
                        href={getReviewPublicUrl(item)}
                        className="font-label text-label-sm text-light-primary hover:underline"
                      >
                        View →
                      </Link>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-pressed={isComparing}
                        onClick={(e) => handleCompare(e, item)}
                        className={`flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded border font-label text-[11px] transition-colors ${
                          isComparing
                            ? 'bg-light-primary text-light-on-primary border-light-primary'
                            : 'border-light-outline-variant text-light-on-surface-variant hover:border-light-primary hover:text-light-primary'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          compare_arrows
                        </span>
                        <span>{isComparing ? 'Comparing' : 'Compare'}</span>
                      </button>

                      <button
                        type="button"
                        aria-pressed={isSaved}
                        aria-label={isSaved ? `Remove ${item.name} from shortlist` : `Save ${item.name} to shortlist`}
                        onClick={(e) => handleBookmark(e, item)}
                        className={`inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded border font-label text-[11px] transition-colors ${
                          isSaved
                            ? 'bg-light-secondary-container text-light-on-secondary-container border-light-secondary/40'
                            : 'border-light-outline-variant text-light-on-surface-variant hover:border-light-primary hover:text-light-primary'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                          {isSaved ? 'bookmark_added' : 'bookmark'}
                        </span>
                        <span>{isSaved ? 'Saved' : 'Save'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <PaginationBar
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          startIndex={pagination.startIndex}
          endIndex={pagination.endIndex}
          itemLabel="profiles"
          onPageChange={(next) => setPage(next)}
          compact
        />

        <div className="flex justify-center pt-1">
          <Link
            href={selectedCategory === 'all' ? '/reviews' : `/categories/${selectedCategory}`}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary hover:text-light-primary font-label text-label-md shadow-card transition-colors"
          >
            <span>Browse all {reviews.length} indexed reviews</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </Link>
        </div>
      </section>
    </div>
  );
}
