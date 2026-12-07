'use client';

import { useEffect, useMemo, useState } from 'react';
import { SITE_URL, type CategorySlug, type ProductReview } from '@/data/reviews';
import {
  ENGAGEMENT_EVENT_NAME,
  rankProfilesForVisitor,
  readTasteGraph,
  recordProfileVisit,
  recordSearchIntent,
  toggleBookmarkLocal,
  toggleCompareLocal,
  type TasteGraphState,
} from '@/lib/engagement';

interface ProfileEngagementActionsProps {
  slug: string;
  name: string;
  category: CategorySlug;
  trackVisit?: boolean;
  compact?: boolean;
}

/**
 * Interactive Save to Shortlist & Pin to Compare controls for profile pages.
 * When trackVisit=true, records the profile visit into the cross-subdomain Taste Graph
 * and sends a lightweight engagement signal to update trending velocity.
 */
export function ProfileEngagementActions({
  slug,
  name,
  category,
  trackVisit = false,
  compact = false,
}: ProfileEngagementActionsProps) {
  const [saved, setSaved] = useState(false);
  const [compared, setCompared] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const taste = readTasteGraph();
      setSaved(taste.bookmarks.includes(slug));
      setCompared(taste.compareSlugs.includes(slug));
    };

    if (trackVisit) {
      recordProfileVisit(slug, category);
      fetch('/api/engagement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'view', slug, category }),
        keepalive: true,
      }).catch(() => {});
    }

    sync();
    window.addEventListener(ENGAGEMENT_EVENT_NAME, sync);
    return () => window.removeEventListener(ENGAGEMENT_EVENT_NAME, sync);
  }, [slug, category, trackVisit]);

  function handleBookmark() {
    const res = toggleBookmarkLocal(slug, category);
    setSaved(res.saved);
    setFeedback(res.saved ? `Saved ${name} to your shortlist` : `Removed ${name} from shortlist`);
    setTimeout(() => setFeedback(null), 2400);
    fetch('/api/bookmarks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, action: res.saved ? 'add' : 'remove' }),
    }).catch(() => {});
  }

  function handleCompare() {
    const res = toggleCompareLocal(slug);
    setCompared(res.pinned);
    setFeedback(
      res.pinned
        ? `Pinned ${name} to Compare bar (${res.state.compareSlugs.length}/3)`
        : `Removed ${name} from Compare`
    );
    setTimeout(() => setFeedback(null), 2400);
    if (res.pinned) {
      fetch('/api/engagement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'compare', slug }),
      }).catch(() => {});
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className={`grid grid-cols-2 ${compact ? 'gap-2' : 'gap-gutter-sm'}`}>
        <button
          type="button"
          onClick={handleBookmark}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${name} from shortlist` : `Save ${name} to shortlist`}
          className={`inline-flex items-center justify-center gap-1.5 rounded border font-label transition-colors ${
            compact ? 'px-3 py-2 text-label-sm' : 'px-3 py-2 text-label-md'
          } ${
            saved
              ? 'border-[#00B67A] bg-[#00B67A]/10 text-[#047857]'
              : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary hover:text-light-primary'
          }`}
        >
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
            {saved ? 'bookmark_added' : 'bookmark'}
          </span>
          <span>{saved ? 'Saved' : 'Save'}</span>
        </button>

        <button
          type="button"
          onClick={handleCompare}
          aria-pressed={compared}
          aria-label={compared ? `Remove ${name} from comparison` : `Compare ${name} side by side`}
          className={`inline-flex items-center justify-center gap-1.5 rounded border font-label transition-colors ${
            compact ? 'px-3 py-2 text-label-sm' : 'px-3 py-2 text-label-md'
          } ${
            compared
              ? 'border-light-primary bg-light-primary/10 text-light-primary'
              : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary hover:text-light-primary'
          }`}
        >
          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
            compare_arrows
          </span>
          <span>{compared ? 'Comparing' : 'Compare'}</span>
        </button>
      </div>
      {feedback && (
        <span
          role="status"
          aria-live="polite"
          className="font-mono text-[11px] text-[#047857] text-center"
        >
          {feedback}
        </span>
      )}
    </div>
  );
}

interface SlimProfileItem {
  slug: string;
  name: string;
  category: CategorySlug;
  categoryLabel?: string;
  subCategory: string;
  websiteDomain?: string;
  editorialScore: number;
  userRating: number;
  userReviewCount: number;
  startingPrice: string;
  hasFreeTier: boolean;
  isOpenSource: boolean;
  url: string;
}

interface PersonalizedNextShelfProps {
  currentSlug: string;
  currentCategory: CategorySlug;
  currentName: string;
  excludeSlugs: string[];
}

/**
 * Bottom-of-profile personalized discovery shelf ("Keep Exploring · Picked For You").
 * Loads lazily client-side from edge-cached /api/profiles so profile SSR stays ultra-fast.
 */
export function PersonalizedNextShelf({
  currentSlug,
  currentCategory,
  currentName,
  excludeSlugs,
}: PersonalizedNextShelfProps) {
  const [taste, setTaste] = useState<TasteGraphState | null>(null);
  const [profiles, setProfiles] = useState<SlimProfileItem[]>([]);
  const [trendingScores, setTrendingScores] = useState<Record<string, number>>({});
  const [isSubdomain, setIsSubdomain] = useState(false);

  useEffect(() => {
    let active = true;
    const sync = () => setTaste(readTasteGraph());
    sync();
    window.addEventListener(ENGAGEMENT_EVENT_NAME, sync);

    if (typeof window !== 'undefined') {
      const host = window.location.hostname.toLowerCase();
      setIsSubdomain(host.endsWith('.verdicta.org') && host !== 'verdicta.org');
    }

    Promise.all([
      fetch('/api/profiles').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/engagement', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([profData, engData]) => {
        if (!active) return;
        const pList = (profData as { profiles?: SlimProfileItem[] } | null)?.profiles;
        if (Array.isArray(pList)) setProfiles(pList);
        const tScores = (engData as { trendingScores?: Record<string, number> } | null)
          ?.trendingScores;
        if (tScores && typeof tScores === 'object') setTrendingScores(tScores);
      })
      .catch(() => {});

    return () => {
      active = false;
      window.removeEventListener(ENGAGEMENT_EVENT_NAME, sync);
    };
  }, [currentSlug]);

  const recommendations = useMemo(() => {
    if (!taste || profiles.length === 0) return [];
    const adapted: ProductReview[] = profiles.map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      categoryLabel: p.categoryLabel || p.subCategory,
      subCategory: p.subCategory,
      tagline: '',
      summary: `${p.subCategory} · Starting at ${p.startingPrice}`,
      editorialVerdict: '',
      editorialScore: p.editorialScore,
      userRating: p.userRating,
      userReviewCount: p.userReviewCount,
      startingPrice: p.startingPrice,
      startingPriceNumeric: 0,
      hasFreeTier: p.hasFreeTier,
      isOpenSource: p.isOpenSource,
      platforms: '',
      bestFor: p.subCategory,
      websiteUrl: p.url,
      websiteDomain: p.websiteDomain || '',
      primaryCompetitorSlug: '',
      schemaCategory: 'WebApplication',
      updatedAt: '',
      updatedIso: '',
      readTime: '',
      heroImageUrl: '',
      heroImageAlt: '',
      author: { name: '', role: '', avatarUrl: '', testDuration: '' },
      pros: [],
      cons: [],
      benchmarks: [],
      pricingTiers: [],
      longFormSections: [],
      faqs: [],
      userReviews: [],
    }));

    const ranked = rankProfilesForVisitor(adapted, taste, {
      trendingScores,
      excludeSlugs: [currentSlug, ...excludeSlugs],
      penalizeRecentlyViewed: true,
    });

    const urlBySlug = new Map(profiles.map((p) => [p.slug, p.url]));
    return ranked.slice(0, 3).map((item) => ({
      slug: item.slug,
      name: item.name,
      category: item.category,
      categoryLabel: item.categoryLabel,
      subCategory: item.subCategory,
      editorialScore: item.editorialScore,
      userRating: item.userRating,
      userReviewCount: item.userReviewCount,
      startingPrice: item.startingPrice,
      matchReason:
        item._matchReason ||
        (item.category === currentCategory
          ? `Related to ${currentName}`
          : 'Picked from your activity'),
      url: urlBySlug.get(item.slug) || `${SITE_URL}/reviews/${item.slug}`,
    }));
  }, [taste, profiles, trendingScores, currentSlug, excludeSlugs, currentCategory, currentName]);

  if (recommendations.length === 0) return null;

  const portalHref = (path: string) => (isSubdomain ? `${SITE_URL}${path}` : path);

  return (
    <section
      aria-labelledby="personalized-next-heading"
      className="pt-gutter-xl border-t border-light-outline-variant flex flex-col gap-gutter-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <span className="inline-flex items-center gap-1.5 font-label text-label-sm uppercase tracking-wider text-light-primary">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              auto_awesome
            </span>
            Keep Exploring · Picked For You
          </span>
          <h2
            id="personalized-next-heading"
            className="font-headline text-headline-md text-light-on-surface"
          >
            Recommended Next Verdicts
          </h2>
        </div>
        <a
          href={portalHref('/reviews')}
          className="font-label text-label-md text-light-primary hover:underline"
        >
          Explore full directory →
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
        {recommendations.map((rec) => {
          const isCompared = Boolean(taste?.compareSlugs.includes(rec.slug));
          const isSaved = Boolean(taste?.bookmarks.includes(rec.slug));
          return (
            <article
              key={rec.slug}
              className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-card hover:border-light-primary transition-colors flex flex-col justify-between gap-gutter-sm"
            >
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-light-primary/10 text-light-primary font-label text-[11px] truncate">
                    {rec.matchReason}
                  </span>
                  <span className="font-mono text-mono-md text-light-secondary tabular-nums shrink-0">
                    {rec.editorialScore.toFixed(1)} / 10
                  </span>
                </div>
                <a
                  href={rec.url}
                  className="font-headline text-headline-sm text-light-on-surface hover:text-light-primary transition-colors"
                >
                  {rec.name}
                </a>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {rec.subCategory} · {rec.startingPrice}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-gutter-xs border-t border-light-outline-variant">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-pressed={isCompared}
                    aria-label={isCompared ? `Remove ${rec.name} from compare` : `Compare ${rec.name} with ${currentName}`}
                    onClick={() => {
                      const res = toggleCompareLocal(rec.slug);
                      if (res.pinned) {
                        fetch('/api/engagement', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ type: 'compare', slug: rec.slug }),
                        }).catch(() => {});
                      }
                    }}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded border font-label text-[12px] transition-colors ${
                      isCompared
                        ? 'border-light-primary bg-light-primary/10 text-light-primary'
                        : 'border-light-outline-variant text-light-on-surface-variant hover:border-light-primary hover:text-light-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      compare_arrows
                    </span>
                    <span>{isCompared ? 'Pinned' : 'Compare'}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={isSaved}
                    aria-label={isSaved ? `Remove ${rec.name} from shortlist` : `Save ${rec.name}`}
                    onClick={() => {
                      const res = toggleBookmarkLocal(rec.slug, rec.category);
                      fetch('/api/bookmarks', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          slug: rec.slug,
                          action: res.saved ? 'add' : 'remove',
                        }),
                      }).catch(() => {});
                    }}
                    className={`inline-flex items-center justify-center w-7 h-7 rounded border transition-colors ${
                      isSaved
                        ? 'border-[#00B67A] bg-[#00B67A]/10 text-[#047857]'
                        : 'border-light-outline-variant text-light-on-surface-variant hover:border-light-primary hover:text-light-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      {isSaved ? 'bookmark_added' : 'bookmark'}
                    </span>
                  </button>
                </div>

                <a
                  href={rec.url}
                  className="font-label text-label-sm text-light-primary hover:underline"
                >
                  Read review →
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/**
 * Tiny client helper mounted on /search so direct search landings immediately train the Taste Graph.
 */
export function SearchIntentRecorder({
  query,
  topCategory,
}: {
  query: string;
  topCategory?: string;
}) {
  useEffect(() => {
    const clean = query.trim();
    if (clean.length >= 2) {
      recordSearchIntent(clean, topCategory);
    }
  }, [query, topCategory]);

  return null;
}
