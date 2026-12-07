'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CATEGORIES,
  getReviewPublicUrl,
  type CategorySlug,
  type ProductReview,
} from '@/data/reviews';
import {
  ENGAGEMENT_EVENT_NAME,
  getTopInterestCategory,
  mergeServerEngagementIntoLocal,
  rankProfilesForVisitor,
  readTasteGraph,
  recordCategoryInterest,
  recordSearchIntent,
  recordSiteVisit,
  resolveVisitorStage,
  type ReviewerTierInfo,
  type TasteGraphState,
} from '@/lib/engagement';

interface HomePersonalizedBandProps {
  reviews: ProductReview[];
  initialTrendingScores?: Record<string, number>;
  onSelectCategory?: (category: CategorySlug) => void;
}

interface EngagementApiResponse {
  ok?: boolean;
  authenticated?: boolean;
  user?: { id: string; name: string; role: string; roleTitle: string } | null;
  trendingScores?: Record<string, number>;
  engagement?: {
    bookmarks: string[];
    recentSlugs: string[];
    recentQueries: string[];
    categoryScores: Record<string, number>;
    reviewedSlugs: string[];
    reviewsCount: number;
    helpfulVotesTotal: number;
    repliesCount: number;
  } | null;
  reviewerTier?: ReviewerTierInfo | null;
}

const QUICK_INTENT_CATEGORIES: CategorySlug[] = [
  'electronics-technology',
  'money-insurance',
  'business-services',
  'shopping-fashion',
  'health-medical',
  'travel-vacation',
  'education-training',
  'beauty-well-being',
];

export function HomePersonalizedBand({
  reviews,
  initialTrendingScores,
  onSelectCategory,
}: HomePersonalizedBandProps) {
  const [hydrated, setHydrated] = useState(false);
  const [taste, setTaste] = useState<TasteGraphState>(() => readTasteGraph());
  const [entryQuery, setEntryQuery] = useState<string>('');
  const [authUser, setAuthUser] = useState<EngagementApiResponse['user']>(null);
  const [serverEngagement, setServerEngagement] = useState<EngagementApiResponse['engagement']>(null);
  const [reviewerTier, setReviewerTier] = useState<ReviewerTierInfo | null>(null);
  const [trendingScores, setTrendingScores] = useState<Record<string, number>>(
    initialTrendingScores || {}
  );

  useEffect(() => {
    let active = true;

    // 1. Capture visit + URL entry-intent signals (?q=, ?category=, utm_term)
    let state = recordSiteVisit();
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const urlQuery = (sp.get('q') || sp.get('utm_term') || sp.get('topic') || '').trim();
      const urlCat = (sp.get('category') || '').trim().toLowerCase();
      if (urlQuery.length >= 2) {
        setEntryQuery(urlQuery);
        state = recordSearchIntent(urlQuery);
      }
      if (urlCat && CATEGORIES.some((c) => c.slug === urlCat)) {
        state = recordCategoryInterest(urlCat, 3);
      }
    }
    setTaste(state);
    setHydrated(true);

    // 2. Sync with signed-in engagement state & live trending counters
    function loadEngagement() {
      fetch('/api/engagement', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null) as Promise<EngagementApiResponse | null>)
        .then((data) => {
          if (!active || !data) return;
          if (data.trendingScores) setTrendingScores(data.trendingScores);
          setAuthUser(data.authenticated && data.user ? data.user : null);
          setServerEngagement(data.engagement || null);
          setReviewerTier(data.reviewerTier || null);

          if (data.authenticated && data.engagement) {
            const merged = mergeServerEngagementIntoLocal(data.engagement);
            setTaste(merged);
            // Push any new local guest signals up to D1 silently
            if (state.bookmarks.length > 0 || state.recentSlugs.length > 0) {
              fetch('/api/engagement', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  type: 'sync',
                  bookmarks: merged.bookmarks,
                  recentSlugs: merged.recentSlugs,
                  recentQueries: merged.recentQueries,
                  categoryScores: merged.categoryScores,
                }),
              }).catch(() => {});
            }
          }
        })
        .catch(() => {});
    }

    loadEngagement();

    const onLocalChange = () => setTaste(readTasteGraph());
    window.addEventListener(ENGAGEMENT_EVENT_NAME, onLocalChange);
    window.addEventListener('verdicta-auth-changed', loadEngagement);
    return () => {
      active = false;
      window.removeEventListener(ENGAGEMENT_EVENT_NAME, onLocalChange);
      window.removeEventListener('verdicta-auth-changed', loadEngagement);
    };
  }, []);

  const stage = useMemo(
    () =>
      resolveVisitorStage({
        isAuthenticated: Boolean(authUser),
        ownedReviewsCount: serverEngagement?.reviewsCount || 0,
        taste,
      }),
    [authUser, serverEngagement?.reviewsCount, taste]
  );

  const recentProfiles = useMemo(
    () =>
      taste.recentSlugs
        .map((slug) => reviews.find((r) => r.slug === slug))
        .filter((r): r is ProductReview => Boolean(r))
        .slice(0, 4),
    [taste.recentSlugs, reviews]
  );

  const reviewedSlugSet = useMemo(
    () => new Set(serverEngagement?.reviewedSlugs || []),
    [serverEngagement?.reviewedSlugs]
  );

  const activeQuery = entryQuery || taste.recentQueries[0] || '';
  const topCatSlug = getTopInterestCategory(taste);
  const topCatMeta = topCatSlug ? CATEGORIES.find((c) => c.slug === topCatSlug) : null;

  const personalizedPicks = useMemo(() => {
    const exclude =
      stage === 'active_reviewer'
        ? Array.from(reviewedSlugSet)
        : recentProfiles.slice(0, 2).map((r) => r.slug);
    return rankProfilesForVisitor(reviews, taste, {
      trendingScores,
      excludeSlugs: exclude,
      boostQuery: activeQuery || undefined,
      penalizeRecentlyViewed: true,
    }).slice(0, 4);
  }, [reviews, taste, trendingScores, activeQuery, stage, reviewedSlugSet, recentProfiles]);

  const unreviewedVisited = useMemo(
    () => recentProfiles.filter((r) => !reviewedSlugSet.has(r.slug)).slice(0, 3),
    [recentProfiles, reviewedSlugSet]
  );

  const activeQuickCategories = useMemo(
    () =>
      QUICK_INTENT_CATEGORIES.map((slug) => CATEGORIES.find((c) => c.slug === slug)).filter(
        (c): c is (typeof CATEGORIES)[number] => Boolean(c)
      ),
    []
  );

  // Render clean zero-CLS default First-Visitor intent strip during SSR before client hydration
  if (!hydrated || stage === 'first_visitor') {
    return (
      <section
        aria-labelledby="intent-picker-heading"
        className="p-5 sm:p-6 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest shadow-card flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-light-primary">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                auto_awesome
              </span>
              Tailor Your Feed
            </span>
            <h2
              id="intent-picker-heading"
              className="font-headline text-headline-sm text-light-on-surface"
            >
              What are you researching today?
            </h2>
          </div>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Pick a topic to personalize your Trust Index &amp; comparisons
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeQuickCategories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => {
                recordCategoryInterest(cat.slug, 4);
                onSelectCategory?.(cat.slug);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary hover:bg-light-surface-variant hover:text-light-primary font-label text-label-sm text-light-on-surface transition-colors"
            >
              <span>{cat.shortName}</span>
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="personalized-hub-heading"
      className="p-5 sm:p-6 rounded-xl border border-light-primary/25 bg-light-surface-container-lowest shadow-card flex flex-col gap-5"
    >
      {/* State-Specific Header Bar */}
      {stage === 'active_reviewer' && authUser && reviewerTier ? (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-light-outline-variant/80">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-light-primary">
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  workspace_premium
                </span>
                Reviewer Impact
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full border font-label text-[11px] ${reviewerTier.badgeClass}`}
              >
                {reviewerTier.label}
              </span>
            </div>
            <h2
              id="personalized-hub-heading"
              className="font-headline text-headline-sm text-light-on-surface"
            >
              Welcome back, {authUser.name} — {serverEngagement?.reviewsCount || 0} published{' '}
              {(serverEngagement?.reviewsCount || 0) === 1 ? 'review' : 'reviews'} ·{' '}
              {serverEngagement?.helpfulVotesTotal || 0} helpful votes
            </h2>
            <div className="flex flex-wrap items-center gap-3 pt-0.5">
              <div className="w-44 h-2 rounded-full bg-light-surface-container overflow-hidden">
                <div
                  className="h-full rounded-full bg-light-primary transition-all"
                  style={{ width: `${reviewerTier.progressPct}%` }}
                />
              </div>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {reviewerTier.hint}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/my-reviews"
              className="px-3.5 py-2 rounded-lg border border-light-outline-variant hover:border-light-primary font-label text-label-sm text-light-on-surface"
            >
              My Reviews ({serverEngagement?.reviewsCount || 0})
            </Link>
            <Link
              href="/submit?mode=review"
              className="px-3.5 py-2 rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm"
            >
              Review Another Brand →
            </Link>
          </div>
        </div>
      ) : stage === 'registered_new' && authUser ? (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-light-outline-variant/80">
          <div className="flex flex-col gap-1">
            <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-light-primary">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                rate_review
              </span>
              Signed-In Member · {taste.bookmarks.length} Saved
            </span>
            <h2
              id="personalized-hub-heading"
              className="font-headline text-headline-sm text-light-on-surface"
            >
              Welcome back, {authUser.name} — ready to share your first review?
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {unreviewedVisited.length > 0
                ? `You recently explored ${unreviewedVisited.map((r) => r.name).join(', ')}. Share a 60-second honest take to help other buyers.`
                : 'Pick any tool or website you actually use to unlock your Reviewer Impact tracker.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {unreviewedVisited[0] ? (
              <Link
                href={`/submit?mode=review&profile=${encodeURIComponent(unreviewedVisited[0].slug)}`}
                className="px-4 py-2 rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm"
              >
                Review {unreviewedVisited[0].name} →
              </Link>
            ) : (
              <Link
                href="/submit?mode=review"
                className="px-4 py-2 rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm"
              >
                Write First Review →
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-light-outline-variant/80">
          <div className="flex flex-col gap-1">
            <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-light-primary">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                history
              </span>
              {activeQuery
                ? `Because you searched "${activeQuery}"`
                : topCatMeta
                ? `Tailored to your ${topCatMeta.shortName} research`
                : 'Pick up where you left off'}
            </span>
            <h2
              id="personalized-hub-heading"
              className="font-headline text-headline-sm text-light-on-surface"
            >
              Recommended for your active research
            </h2>
          </div>

          {(recentProfiles.length >= 2 || taste.bookmarks.length >= 1) && (
            <Link
              href="/auth?mode=signup"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-light-primary/40 bg-light-surface-variant text-light-primary hover:bg-light-primary hover:text-light-on-primary font-label text-label-sm transition-colors shrink-0"
            >
              Save shortlist across devices →
            </Link>
          )}
        </div>
      )}

      {/* Recently Viewed Strip (Continue Research) */}
      {recentProfiles.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Recently viewed:
          </span>
          {recentProfiles.map((p) => (
            <a
              key={p.slug}
              href={getReviewPublicUrl(p)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary font-label text-label-sm text-light-on-surface"
            >
              <span>{p.name}</span>
              <span className="font-mono text-[11px] text-light-secondary">
                {p.editorialScore.toFixed(1)}
              </span>
            </a>
          ))}
        </div>
      )}

      {/* Personalized Next-Click Recommendations Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
        {personalizedPicks.map((item) => (
          <a
            key={item.slug}
            href={getReviewPublicUrl(item)}
            className="group p-4 rounded-lg border border-light-outline-variant bg-light-surface-container-low/50 hover:bg-light-surface-container-lowest hover:border-light-primary hover:shadow-card transition-all flex flex-col justify-between gap-2.5"
          >
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-headline text-label-lg font-semibold text-light-on-surface group-hover:text-light-primary truncate">
                  {item.name}
                </span>
                <span className="font-mono text-[11px] font-semibold text-light-secondary shrink-0">
                  {item.editorialScore.toFixed(1)}/10
                </span>
              </div>
              {item._matchReason && (
                <span className="self-start px-2 py-0.5 rounded bg-light-surface-variant text-light-primary font-mono text-[10px]">
                  {item._matchReason}
                </span>
              )}
              <p className="font-body text-body-sm text-light-on-surface-variant line-clamp-2">
                {item.summary}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant/60 font-label text-label-sm">
              <span className="font-mono text-[11px] text-light-on-surface-variant">
                {item.startingPrice}
              </span>
              <span className="text-light-primary group-hover:underline">
                {stage === 'active_reviewer' ? 'Compare / Review →' : 'Explore →'}
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
