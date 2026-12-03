'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CATEGORIES, getReviewPublicUrl, type CategorySlug, type ProductReview } from '@/data/reviews';
import { EditorialImage } from '@/components/EditorialImage';

interface HomeInteractiveSectionProps {
  reviews: ProductReview[];
}

export function HomeInteractiveSection({ reviews }: HomeInteractiveSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategorySlug | 'all'>('all');

  const featuredReview =
    selectedCategory === 'all'
      ? reviews.find((r) => r.slug === 'linear') || reviews[0]
      : reviews.find((r) => r.category === selectedCategory) || reviews[0];

  const latestList = reviews
    .filter((r) => {
      if (selectedCategory === 'all') {
        return r.slug !== featuredReview.slug;
      }
      return r.category === selectedCategory && r.slug !== featuredReview.slug;
    })
    .slice(0, 4);

  const fallbackLatest =
    latestList.length > 0
      ? latestList
      : reviews.filter((r) => r.slug !== featuredReview.slug).slice(0, 3);

  return (
    <>
      {/* Category Filter Chips */}
      <div
        id="categories"
        className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant overflow-x-auto pb-1"
        role="group"
        aria-label="Filter reviews by category"
      >
        <button
          type="button"
          aria-pressed={selectedCategory === 'all'}
          onClick={() => setSelectedCategory('all')}
          className={`shrink-0 inline-flex items-center gap-gutter-xs px-3.5 py-1.5 rounded-full border transition-colors duration-state-change ease-state-change ${
            selectedCategory === 'all'
              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
              : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary hover:text-light-primary'
          }`}
        >
          <span className="font-label text-label-md">All reviews</span>
        </button>

        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.slug;
          return (
            <button
              key={cat.slug}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedCategory(cat.slug)}
              className={`shrink-0 inline-flex items-center gap-gutter-xs px-3.5 py-1.5 rounded-full border transition-colors duration-state-change ease-state-change ${
                active
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary hover:text-light-primary'
              }`}
            >
              <span className="font-label text-label-md">{cat.name}</span>
            </button>
          );
        })}
      </div>

      {/* Magazine Split Hero: Review of the Week + Live Index */}
      <section aria-labelledby="featured-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left 7 cols: Featured Editorial Verdict */}
        <article className="lg:col-span-7 flex flex-col gap-gutter-lg p-gutter-md lg:p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <span className="inline-flex items-center gap-gutter-xs px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container shrink-0">
              <span className="material-symbols-outlined material-symbols-filled text-[16px]" aria-hidden="true">
                verified
              </span>
              <span className="font-label text-label-sm">
                {selectedCategory === 'all' ? 'Review of the week' : `${featuredReview.categoryLabel} Pick`}
              </span>
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              Updated {featuredReview.updatedAt}
            </span>
          </div>

          <EditorialImage
            src={featuredReview.heroImageUrl}
            alt={featuredReview.heroImageAlt}
            fallbackLabel={`${featuredReview.name} Lab Review`}
            priority
            className="w-full h-48 sm:h-56 lg:h-72 object-cover rounded border border-light-outline-variant dark:border-dark-outline-variant"
          />

          <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-start">
            <div className="md:col-span-8 flex flex-col gap-gutter-sm">
              <h2
                id="featured-heading"
                className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance"
              >
                {featuredReview.slug === 'linear'
                  ? 'Linear 2026 Review: Still the benchmark for product speed'
                  : featuredReview.tagline}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                {featuredReview.summary}
              </p>
            </div>
            <div className="md:col-span-4 flex flex-col gap-gutter-sm p-gutter-md rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Editorial</span>
                <span className="font-mono text-mono-lg text-light-primary dark:text-dark-primary tabular-nums">
                  {featuredReview.editorialScore.toFixed(1)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">User avg</span>
                <span className="font-mono text-mono-md text-light-secondary dark:text-dark-secondary tabular-nums">
                  {featuredReview.userRating.toFixed(1)} ★ ({featuredReview.userReviewCount.toLocaleString()})
                </span>
              </div>
            </div>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <EditorialImage
                src={featuredReview.author.avatarUrl}
                alt={`${featuredReview.author.name}, ${featuredReview.author.role}`}
                fallbackLabel={featuredReview.author.name[0]}
                className="w-8 h-8 rounded-full object-cover border border-light-outline-variant dark:border-dark-outline-variant shrink-0"
              />
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                {featuredReview.author.name} · {featuredReview.author.role}
              </span>
            </div>
            <Link
              href={getReviewPublicUrl(featuredReview)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-xs px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors duration-state-change shrink-0"
            >
              <span className="font-label text-label-lg">Read full review</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
          </footer>
        </article>

        {/* Right 5 cols: Live Index of Latest Reviews */}
        <aside aria-labelledby="latest-heading" className="lg:col-span-5 flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 id="latest-heading" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Latest verified verdicts
            </h2>
            <Link
              href={selectedCategory === 'all' ? '/reviews' : `/categories/${selectedCategory}`}
              className="text-light-primary dark:text-dark-primary hover:underline shrink-0"
            >
              <span className="font-label text-label-md">View all {reviews.length}</span>
            </Link>
          </div>

          <div className="flex flex-col gap-gutter-md">
            {fallbackLatest.map((item) => (
              <Link
                key={item.slug}
                href={getReviewPublicUrl(item)}
                className="review-card group flex flex-col gap-gutter-sm p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest hover:border-light-primary transition-colors duration-state-change"
              >
                <div className="flex items-start justify-between gap-gutter-md">
                  <div>
                    <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                      {item.subCategory}
                    </span>
                    <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface group-hover:text-light-primary transition-colors">
                      {item.name}
                    </h3>
                  </div>
                  <span className="font-mono text-mono-md text-light-secondary dark:text-dark-secondary tabular-nums shrink-0">
                    {item.editorialScore.toFixed(1)} / 10
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                  {item.summary}
                </p>
                <div className="flex items-center justify-between pt-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span className="font-mono text-mono-sm tabular-nums">
                    {item.userRating.toFixed(1)} ★ ({item.userReviewCount.toLocaleString()} users)
                  </span>
                  <span className="font-mono text-mono-sm tabular-nums">
                    {item.updatedAt.replace(/,\s*/, ' ').replace(/\s+\d+,/, '')}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </aside>
      </section>
    </>
  );
}
