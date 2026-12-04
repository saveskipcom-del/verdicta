'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { CATEGORIES, getReviewPublicUrl, type CategorySlug, type ProductReview } from '@/data/reviews';
import { TrustStars } from '@/components/TrustStars';
import { PaginationBar } from '@/components/PaginationBar';
import { paginateItems } from '@/lib/pagination';

interface HomeInteractiveSectionProps {
  reviews: ProductReview[];
}

export function HomeInteractiveSection({ reviews }: HomeInteractiveSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategorySlug | 'all'>('all');
  const [page, setPage] = useState(1);

  const filteredList = useMemo(
    () =>
      reviews.filter((r) => (selectedCategory === 'all' ? true : r.category === selectedCategory)),
    [reviews, selectedCategory]
  );
  const pagination = useMemo(() => paginateItems(filteredList, page, 8), [filteredList, page]);
  const filteredReviews = pagination.items;

  return (
    <section id="trust-index" aria-labelledby="trust-index-heading" className="flex flex-col gap-gutter-lg">
      {/* Header + Category Filter Pills */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-1">
          <h2
            id="trust-index-heading"
            className="font-headline text-headline-md lg:text-[26px] tracking-tight text-light-on-surface dark:text-dark-on-surface"
          >
            Verdicta Trust Index
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Real-time verified user ratings, editorial benchmarks, and direct subdomain profiles.
          </p>
        </div>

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
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary shadow-sm'
                : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary hover:text-light-primary'
            }`}
          >
            All ({reviews.length})
          </button>

          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                aria-pressed={active}
                onClick={() => {
                setSelectedCategory(cat.slug);
                setPage(1);
              }}
                className={`shrink-0 px-3.5 py-1.5 rounded-full border font-label text-label-sm transition-colors ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary shadow-sm'
                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary hover:text-light-primary'
                }`}
              >
                {cat.shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4-Column Crisp White Brand Card Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        {filteredReviews.map((item) => {
          const initial = item.name.slice(0, 1).toUpperCase();
          return (
            <Link
              key={item.slug}
              href={getReviewPublicUrl(item)}
              className="group flex flex-col justify-between gap-gutter-md p-5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest shadow-card hover:border-light-primary hover:shadow-hero transition-all duration-state-change"
            >
              <div className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface-variant dark:bg-dark-surface-container text-light-primary dark:text-dark-primary font-headline font-bold text-base shrink-0 border border-light-primary/15">
                      {initial}
                    </span>
                    <div className="flex flex-col min-w-0">
                      <h3 className="font-headline text-label-lg font-semibold text-light-on-surface dark:text-dark-on-surface group-hover:text-light-primary truncate">
                        {item.name}
                      </h3>
                      <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {item.websiteDomain}
                      </span>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-mono text-label-sm font-semibold tabular-nums shrink-0">
                    {item.userRating.toFixed(1)} ★
                  </span>
                </div>

                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2 text-pretty">
                  {item.summary}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant/80 dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <div className="flex items-center gap-1.5">
                  <TrustStars rating={item.userRating} size="xs" />
                  <span className="font-mono text-[11px] tabular-nums">
                    ({item.userReviewCount.toLocaleString()})
                  </span>
                </div>
                <span className="font-label text-label-sm text-light-primary dark:text-dark-primary group-hover:underline">
                  View profile →
                </span>
              </div>
            </Link>
          );
        })}
      </div>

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
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container hover:border-light-primary hover:text-light-primary font-label text-label-md shadow-card transition-colors"
        >
          <span>Browse all {reviews.length} indexed reviews</span>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_forward
          </span>
        </Link>
      </div>
    </section>
  );
}
