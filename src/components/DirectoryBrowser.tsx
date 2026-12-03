'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { CATEGORIES, getReviewPublicUrl, type CategorySlug, type ProductReview } from '@/data/reviews';
import { useCompareTray } from '@/components/CompareTray';

type SortOption = 'editorial' | 'user-rating' | 'most-reviewed' | 'lowest-price';

interface DirectoryBrowserProps {
  reviews: ProductReview[];
  initialCategory?: CategorySlug | null;
  pageTitle: string;
  pageDescription: string;
  breadcrumbLabel: string;
  parentBreadcrumb?: { label: string; href: string };
}

export function DirectoryBrowser({
  reviews,
  initialCategory = null,
  pageTitle,
  pageDescription,
  breadcrumbLabel,
  parentBreadcrumb,
}: DirectoryBrowserProps) {
  const [selectedCategories, setSelectedCategories] = useState<CategorySlug[]>(
    initialCategory ? [initialCategory] : []
  );
  const [freeTierOnly, setFreeTierOnly] = useState(false);
  const [openSourceOnly, setOpenSourceOnly] = useState(false);
  const [minScore, setMinScore] = useState<number>(0);
  const [keyword, setKeyword] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('editorial');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const { hasItem, toggleItem } = useCompareTray();

  const toggleCategory = (slug: CategorySlug) => {
    setSelectedCategories((prev) =>
      prev.includes(slug) ? prev.filter((c) => c !== slug) : [...prev, slug]
    );
  };

  const filteredAndSorted = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const filtered = reviews.filter((r) => {
      if (selectedCategories.length > 0 && !selectedCategories.includes(r.category)) {
        return false;
      }
      if (freeTierOnly && !r.hasFreeTier) return false;
      if (openSourceOnly && !r.isOpenSource) return false;
      if (minScore > 0 && r.editorialScore < minScore) return false;
      if (q) {
        const hay = `${r.name} ${r.subCategory} ${r.summary} ${r.bestFor}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'user-rating':
          return b.userRating - a.userRating || b.userReviewCount - a.userReviewCount;
        case 'most-reviewed':
          return b.userReviewCount - a.userReviewCount;
        case 'lowest-price':
          return a.startingPriceNumeric - b.startingPriceNumeric || b.editorialScore - a.editorialScore;
        case 'editorial':
        default:
          return b.editorialScore - a.editorialScore;
      }
    });
  }, [reviews, selectedCategories, freeTierOnly, openSourceOnly, minScore, keyword, sortBy]);

  const activeFilterCount =
    selectedCategories.length +
    (freeTierOnly ? 1 : 0) +
    (openSourceOnly ? 1 : 0) +
    (minScore > 0 ? 1 : 0) +
    (keyword.trim() ? 1 : 0);

  const resetAll = () => {
    setSelectedCategories([]);
    setFreeTierOnly(false);
    setOpenSourceOnly(false);
    setMinScore(0);
    setKeyword('');
  };

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-page-margin py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-lg lg:gap-gutter-xl">
      {/* Directory Header & Breadcrumb */}
      <div className="flex flex-col gap-gutter-sm">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-gutter-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <Link href="/" className="hover:text-light-primary dark:hover:text-dark-primary">
            <span className="font-label text-label-md">Home</span>
          </Link>
          {parentBreadcrumb && (
            <>
              <span aria-hidden="true">/</span>
              <Link href={parentBreadcrumb.href} className="hover:text-light-primary dark:hover:text-dark-primary">
                <span className="font-label text-label-md">{parentBreadcrumb.label}</span>
              </Link>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">{breadcrumbLabel}</span>
        </nav>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md lg:gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              {pageTitle}
            </h1>
            <p className="font-body text-body-sm md:text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {pageDescription}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between md:justify-end gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className="lg:hidden inline-flex items-center gap-gutter-xs px-3 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                tune
              </span>
              <span className="font-label text-label-md">
                Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
              </span>
            </button>

            <div className="hidden md:inline-flex rounded border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
              <button
                type="button"
                aria-label="Table view"
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1.5 inline-flex items-center ${
                  viewMode === 'table'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  table_rows
                </span>
              </button>
              <button
                type="button"
                aria-label="Card grid view"
                onClick={() => setViewMode('grid')}
                className={`px-2.5 py-1.5 inline-flex items-center ${
                  viewMode === 'grid'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  grid_view
                </span>
              </button>
            </div>

            <div className="flex items-center gap-gutter-sm">
              <label htmlFor="directory-sort" className="hidden sm:inline font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Sort by:
              </label>
              <select
                id="directory-sort"
                aria-label="Sort reviews"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-body-sm text-light-on-surface dark:text-dark-on-surface px-3 py-2 focus:border-light-primary focus:outline-none"
              >
                <option value="editorial">Highest Editorial Score</option>
                <option value="user-rating">Highest User Rating</option>
                <option value="most-reviewed">Most Reviewed</option>
                <option value="lowest-price">Lowest Starting Price</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* 3-col Filter Sidebar + 9-col Sortable Table & Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <aside
          aria-label="Directory filters"
          className={`${
            mobileFiltersOpen ? 'flex' : 'hidden'
          } lg:flex lg:col-span-3 p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex-col gap-gutter-lg`}
        >
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="dir-keyword" className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              Filter keyword
            </label>
            <input
              id="dir-keyword"
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="e.g. Postgres, AI, speed..."
              className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center justify-between">
              <h2 className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">Category</h2>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAll}
                  className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                >
                  Reset
                </button>
              )}
            </div>
            {CATEGORIES.map((cat) => (
              <label key={cat.slug} className="flex items-center gap-gutter-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(cat.slug)}
                  onChange={() => toggleCategory(cat.slug)}
                  className="w-4 h-4 rounded-sm border-light-outline-variant accent-light-primary"
                />
                <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                  {cat.name} ({cat.totalIndexCount})
                </span>
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">Pricing &amp; License</h2>
            <label className="flex items-center gap-gutter-sm cursor-pointer">
              <input
                type="checkbox"
                checked={freeTierOnly}
                onChange={(e) => setFreeTierOnly(e.target.checked)}
                className="w-4 h-4 rounded-sm border-light-outline-variant accent-light-primary"
              />
              <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                Free tier available
              </span>
            </label>
            <label className="flex items-center gap-gutter-sm cursor-pointer">
              <input
                type="checkbox"
                checked={openSourceOnly}
                onChange={(e) => setOpenSourceOnly(e.target.checked)}
                className="w-4 h-4 rounded-sm border-light-outline-variant accent-light-primary"
              />
              <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                Open source
              </span>
            </label>
          </div>

          <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant">
            <h2 className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
              Minimum Editorial Score
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {[0, 8.5, 9.0, 9.2].map((threshold) => (
                <button
                  key={threshold}
                  type="button"
                  onClick={() => setMinScore(threshold)}
                  className={`px-2.5 py-1 rounded-full border font-mono text-mono-sm transition-colors ${
                    minScore === threshold
                      ? 'bg-light-primary text-light-on-primary border-light-primary'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant'
                  }`}
                >
                  {threshold === 0 ? 'All' : `${threshold.toFixed(1)}+`}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <section aria-label="Leaderboard results" className="lg:col-span-9 flex flex-col gap-gutter-lg min-w-0">
          {/* Active Filter Chips */}
          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-gutter-sm">
              {selectedCategories.map((slug) => {
                const cat = CATEGORIES.find((c) => c.slug === slug);
                if (!cat) return null;
                return (
                  <span
                    key={slug}
                    className="inline-flex items-center gap-gutter-xs pl-3 pr-2 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant"
                  >
                    <span className="font-label text-label-md">{cat.name}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${cat.name}`}
                      onClick={() => toggleCategory(slug)}
                      className="inline-flex items-center justify-center w-4 h-4 rounded-full text-light-on-surface-variant"
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        close
                      </span>
                    </button>
                  </span>
                );
              })}
              {freeTierOnly && (
                <span className="inline-flex items-center gap-gutter-xs pl-3 pr-2 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="font-label text-label-md">Free tier available</span>
                  <button
                    type="button"
                    aria-label="Remove Free tier available"
                    onClick={() => setFreeTierOnly(false)}
                    className="inline-flex items-center justify-center w-4 h-4 rounded-full"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </span>
              )}
              {openSourceOnly && (
                <span className="inline-flex items-center gap-gutter-xs pl-3 pr-2 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="font-label text-label-md">Open source</span>
                  <button
                    type="button"
                    aria-label="Remove Open source"
                    onClick={() => setOpenSourceOnly(false)}
                    className="inline-flex items-center justify-center w-4 h-4 rounded-full"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </span>
              )}
              {minScore > 0 && (
                <span className="inline-flex items-center gap-gutter-xs pl-3 pr-2 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant">
                  <span className="font-label text-label-md">Score {minScore.toFixed(1)}+</span>
                  <button
                    type="button"
                    aria-label="Remove minimum score filter"
                    onClick={() => setMinScore(0)}
                    className="inline-flex items-center justify-center w-4 h-4 rounded-full"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </span>
              )}
            </div>
          )}

          {filteredAndSorted.length === 0 ? (
            <div className="p-gutter-xl rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-center flex flex-col items-center gap-gutter-sm">
              <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                No matching products found
              </span>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Try removing one of your active filters to view all reviewed tools.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="mt-2 px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
              >
                Reset all filters
              </button>
            </div>
          ) : (
            <>
              {viewMode === 'table' ? (
                <div className="hidden md:block w-full overflow-x-auto rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
                  <table className="w-full min-w-[640px] text-left border-collapse">
                    <thead className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
                      <tr>
                        <th scope="col" className="px-4 py-3 text-light-on-surface-variant w-10">
                          <span className="sr-only">Compare</span>
                        </th>
                        <th scope="col" className="px-4 py-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          <span className="font-label text-label-md">Product / Website</span>
                        </th>
                        <th scope="col" className="px-4 py-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          <span className="font-label text-label-md">Category</span>
                        </th>
                        <th
                          scope="col"
                          aria-sort={sortBy === 'editorial' ? 'descending' : 'none'}
                          className={`px-4 py-3 ${
                            sortBy === 'editorial'
                              ? 'text-light-primary dark:text-dark-primary'
                              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          <span className="font-label text-label-md">Editorial</span>
                        </th>
                        <th
                          scope="col"
                          aria-sort={sortBy === 'user-rating' ? 'descending' : 'none'}
                          className={`px-4 py-3 ${
                            sortBy === 'user-rating'
                              ? 'text-light-primary dark:text-dark-primary'
                              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          <span className="font-label text-label-md">User Avg</span>
                        </th>
                        <th scope="col" className="px-4 py-3 text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                          <span className="font-label text-label-md">Starting Price</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                      {filteredAndSorted.map((item) => {
                        const isCompared = hasItem(item.slug);
                        return (
                          <tr key={item.slug} className="hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container/50 transition-colors">
                            <td className="px-4 py-3.5">
                              <input
                                type="checkbox"
                                aria-label={`Select ${item.name} to compare`}
                                checked={isCompared}
                                onChange={() => toggleItem({ slug: item.slug, name: item.name })}
                                className="w-4 h-4 rounded-sm border-light-outline-variant accent-light-primary cursor-pointer"
                              />
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-gutter-sm">
                                <Link
                                  href={getReviewPublicUrl(item)}
                                  className="text-light-primary dark:text-dark-primary hover:underline"
                                >
                                  <span className="font-label text-label-lg">{item.name}</span>
                                </Link>
                                {item.isOpenSource && (
                                  <span className="px-1.5 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container font-mono text-mono-sm">
                                    OSS
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              <span className="font-body text-body-sm">{item.subCategory}</span>
                            </td>
                            <td className="px-4 py-3.5 text-light-primary dark:text-dark-primary">
                              <span className="font-mono text-mono-md tabular-nums">
                                {item.editorialScore.toFixed(1)} / 10
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-light-secondary dark:text-dark-secondary">
                              <span className="font-mono text-mono-md tabular-nums">
                                {item.userRating.toFixed(1)} ★ ({item.userReviewCount.toLocaleString()})
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              <span className="font-mono text-mono-md tabular-nums">{item.startingPrice}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="hidden md:grid grid-cols-2 gap-gutter-md">
                  {filteredAndSorted.map((item) => {
                    const isCompared = hasItem(item.slug);
                    return (
                      <div
                        key={item.slug}
                        className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col justify-between gap-gutter-sm hover:border-light-primary transition-colors"
                      >
                        <div className="flex flex-col gap-gutter-xs">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                                {item.subCategory}
                              </span>
                              <Link href={getReviewPublicUrl(item)} className="block">
                                <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface hover:text-light-primary">
                                  {item.name}
                                </h2>
                              </Link>
                            </div>
                            <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums">
                              {item.editorialScore.toFixed(1)} / 10
                            </span>
                          </div>
                          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {item.summary}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
                          <span className="font-mono text-mono-sm text-light-secondary dark:text-dark-secondary tabular-nums">
                            {item.userRating.toFixed(1)} ★ ({item.userReviewCount.toLocaleString()}) · {item.startingPrice}
                          </span>
                          <label className="inline-flex items-center gap-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isCompared}
                              onChange={() => toggleItem({ slug: item.slug, name: item.name })}
                              className="w-3.5 h-3.5 accent-light-primary"
                            />
                            <span className="font-label text-label-sm">Compare</span>
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Ranked Mobile Directory Cards */}
              <div className="md:hidden flex flex-col gap-gutter-md">
                {filteredAndSorted.map((item) => {
                  const isCompared = hasItem(item.slug);
                  return (
                    <div
                      key={item.slug}
                      className="flex flex-col gap-gutter-sm p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest"
                    >
                      <Link href={getReviewPublicUrl(item)} className="flex items-start justify-between gap-gutter-sm">
                        <div>
                          <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                            {item.subCategory}
                          </span>
                          <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                            {item.name}
                          </h2>
                        </div>
                        <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                          {item.editorialScore.toFixed(1)} / 10
                        </span>
                      </Link>
                      <div className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <span className="font-mono text-mono-sm text-light-secondary dark:text-dark-secondary tabular-nums">
                          {item.userRating.toFixed(1)} ★ ({item.userReviewCount.toLocaleString()})
                        </span>
                        <div className="flex items-center gap-gutter-md">
                          <span className="font-mono text-mono-sm tabular-nums">
                            From {item.startingPrice}
                          </span>
                          <label className="inline-flex items-center gap-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isCompared}
                              onChange={() => toggleItem({ slug: item.slug, name: item.name })}
                              className="w-3.5 h-3.5 accent-light-primary"
                            />
                            <span className="font-label text-label-sm">Compare</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
