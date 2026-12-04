'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CATEGORIES,
  CATEGORY_VISUALS,
  type ProductReview,
} from '@/data/reviews';

interface CategoriesDirectoryClientProps {
  reviews: ProductReview[];
}

export function CategoriesDirectoryClient({ reviews }: CategoriesDirectoryClientProps) {
  const [query, setQuery] = useState('');

  const categoryData = useMemo(() => {
    const counts = new Map<string, { count: number; totalRating: number }>();
    for (const r of reviews) {
      const prev = counts.get(r.category) || { count: 0, totalRating: 0 };
      counts.set(r.category, {
        count: prev.count + 1,
        totalRating: prev.totalRating + (r.userRating || 4.5),
      });
    }

    const q = query.trim().toLowerCase();

    return CATEGORIES.map((cat) => {
      const stats = counts.get(cat.slug) || { count: 0, totalRating: 0 };
      const avgRating = stats.count > 0 ? stats.totalRating / stats.count : 0;
      const matchedSubs = q
        ? cat.subcategories.filter((s) => s.toLowerCase().includes(q))
        : cat.subcategories;
      const catNameMatches = cat.name.toLowerCase().includes(q);
      const visible = !q || catNameMatches || matchedSubs.length > 0;

      return {
        ...cat,
        count: stats.count,
        avgRating,
        visual: CATEGORY_VISUALS[cat.slug],
        visible,
        matchedSubSet: new Set(matchedSubs),
      };
    }).filter((c) => c.visible);
  }, [reviews, query]);

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Live Category & Subcategory Search Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-card">
        <div className="relative flex-1 max-w-xl">
          <span
            className="material-symbols-outlined text-[20px] text-light-outline absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter 22 categories & 180+ subcategories (e.g. Pet Stores, Plumbing, Banking, Gaming)..."
            aria-label="Filter categories and subcategories"
            className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low pl-10 pr-4 py-2.5 text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
          />
        </div>
        <div className="font-mono text-mono-sm text-light-on-surface-variant shrink-0">
          Showing {categoryData.length} of {CATEGORIES.length} categories
        </div>
      </div>

      {categoryData.length === 0 ? (
        <div className="p-gutter-xl rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-lowest text-center flex flex-col items-center gap-gutter-sm">
          <p className="font-headline text-headline-sm text-light-on-surface">
            No category or subcategory matched &ldquo;{query}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="px-4 py-2 rounded-lg bg-light-primary text-light-on-primary font-label text-label-md"
          >
            Show all {CATEGORIES.length} categories
          </button>
        </div>
      ) : (
        <section
          aria-label="All 22 Categories & Subcategories"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg"
        >
          {categoryData.map((cat) => {
            const q = query.trim().toLowerCase();
            return (
              <article
                key={cat.slug}
                className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-card flex flex-col overflow-hidden"
              >
                {/* Category Header Band */}
                <div className="p-5 border-b border-light-outline-variant/70 bg-light-surface-container-low/40 flex items-center justify-between gap-3">
                  <Link
                    href={`/categories/${cat.slug}`}
                    className="flex items-center gap-3 min-w-0 group"
                  >
                    <span
                      className={`inline-flex items-center justify-center w-10 h-10 rounded-xl border shrink-0 ${cat.visual.boxBg} ${cat.visual.iconColor}`}
                    >
                      <span className="material-symbols-outlined text-[21px]" aria-hidden="true">
                        {cat.visual.icon}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-headline text-headline-sm font-bold text-light-on-surface group-hover:text-light-primary transition-colors truncate">
                        {cat.name}
                      </h2>
                      <span className="font-mono text-[11px] text-light-on-surface-variant">
                        {cat.subcategories.length} specialties
                        {cat.count > 0 ? ` · ${cat.count} live` : ''}
                      </span>
                    </div>
                  </Link>

                  <Link
                    href={`/categories/${cat.slug}`}
                    className="px-2.5 py-1 rounded-full border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary font-label text-[11px] text-light-primary shrink-0"
                  >
                    Explore →
                  </Link>
                </div>

                {/* Clickable Subcategories List */}
                <ul className="p-4 flex flex-col gap-1.5 flex-1">
                  {cat.subcategories.map((sub) => {
                    const highlighted = Boolean(q && cat.matchedSubSet.has(sub));
                    return (
                      <li key={sub}>
                        <Link
                          href={`/categories/${cat.slug}?sub=${encodeURIComponent(sub)}`}
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded text-body-sm transition-colors ${
                            highlighted
                              ? 'bg-light-primary/10 text-light-primary font-medium'
                              : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                          }`}
                        >
                          <span>{sub}</span>
                          <span className="text-[12px] text-light-outline" aria-hidden="true">
                            ›
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
