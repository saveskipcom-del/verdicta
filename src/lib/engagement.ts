import type { CategorySlug, ProductReview } from '@/data/reviews';

export const TASTE_COOKIE_NAME = 'verdicta_taste';
export const COMPARE_COOKIE_NAME = 'verdicta_compare';
export const ENGAGEMENT_EVENT_NAME = 'verdicta-engagement-changed';

export interface TasteGraphState {
  visitCount: number;
  lastVisitDay: string;
  recentSlugs: string[];
  recentQueries: string[];
  categoryScores: Record<string, number>;
  bookmarks: string[];
  compareSlugs: string[];
}

export interface ReviewerTierInfo {
  id: 'member' | 'contributor' | 'top_reviewer';
  label: string;
  badgeClass: string;
  nextTierLabel: string | null;
  progressPct: number;
  reviewsCount: number;
  helpfulVotes: number;
  hint: string;
}

export type VisitorStage =
  | 'first_visitor'
  | 'repeat_guest'
  | 'registered_new'
  | 'active_reviewer';

const EMPTY_TASTE: TasteGraphState = {
  visitCount: 0,
  lastVisitDay: '',
  recentSlugs: [],
  recentQueries: [],
  categoryScores: {},
  bookmarks: [],
  compareSlugs: [],
};

function getCookieDomainAttr(): string {
  if (typeof window === 'undefined') return '';
  const host = window.location.hostname.toLowerCase();
  if (host === 'verdicta.org' || host.endsWith('.verdicta.org')) {
    return '; Domain=.verdicta.org';
  }
  return '';
}

function readRawCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      try {
        return decodeURIComponent(trimmed.slice(prefix.length));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function writeRawCookie(name: string, value: string, maxAgeSeconds: number) {
  if (typeof document === 'undefined') return;
  const secure =
    typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${getCookieDomainAttr()}${secure}`;
}

function sanitizeSlug(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 72);
}

function sanitizeQuery(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[<>"'`]/g, '').trim().slice(0, 48);
}

export function readTasteGraph(): TasteGraphState {
  if (typeof window === 'undefined') return { ...EMPTY_TASTE };

  let parsed: Partial<TasteGraphState> | null = null;
  const cookieRaw = readRawCookie(TASTE_COOKIE_NAME);
  if (cookieRaw) {
    try {
      parsed = JSON.parse(cookieRaw) as Partial<TasteGraphState>;
    } catch {
      parsed = null;
    }
  }
  if (!parsed) {
    try {
      const ls = window.localStorage.getItem(TASTE_COOKIE_NAME);
      if (ls) parsed = JSON.parse(ls) as Partial<TasteGraphState>;
    } catch {
      parsed = null;
    }
  }

  let compareSlugs: string[] = [];
  const compareRaw = readRawCookie(COMPARE_COOKIE_NAME);
  if (compareRaw) {
    compareSlugs = compareRaw
      .split(',')
      .map(sanitizeSlug)
      .filter(Boolean)
      .slice(0, 3);
  } else if (Array.isArray(parsed?.compareSlugs)) {
    compareSlugs = parsed.compareSlugs.map(sanitizeSlug).filter(Boolean).slice(0, 3);
  }

  const categoryScores: Record<string, number> = {};
  if (parsed?.categoryScores && typeof parsed.categoryScores === 'object') {
    for (const [k, v] of Object.entries(parsed.categoryScores)) {
      const cleanKey = sanitizeSlug(k);
      const num = Number(v);
      if (cleanKey && Number.isFinite(num) && num > 0) {
        categoryScores[cleanKey] = Math.min(20, Math.round(num * 10) / 10);
      }
    }
  }

  return {
    visitCount: Math.max(0, Math.min(999, Number(parsed?.visitCount) || 0)),
    lastVisitDay: typeof parsed?.lastVisitDay === 'string' ? parsed.lastVisitDay.slice(0, 10) : '',
    recentSlugs: Array.isArray(parsed?.recentSlugs)
      ? Array.from(new Set(parsed.recentSlugs.map(sanitizeSlug).filter(Boolean))).slice(0, 8)
      : [],
    recentQueries: Array.isArray(parsed?.recentQueries)
      ? Array.from(new Set(parsed.recentQueries.map(sanitizeQuery).filter(Boolean))).slice(0, 5)
      : [],
    categoryScores,
    bookmarks: Array.isArray(parsed?.bookmarks)
      ? Array.from(new Set(parsed.bookmarks.map(sanitizeSlug).filter(Boolean))).slice(0, 16)
      : [],
    compareSlugs,
  };
}

export function saveTasteGraph(next: TasteGraphState): TasteGraphState {
  // Keep cookie compact (< 1.2 KB) across apex + *.verdicta.org subdomains
  const topCategories = Object.fromEntries(
    Object.entries(next.categoryScores)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([k, v]) => [k, Math.round(v * 10) / 10])
  );

  const compact: TasteGraphState = {
    visitCount: Math.max(0, Math.min(999, next.visitCount)),
    lastVisitDay: next.lastVisitDay.slice(0, 10),
    recentSlugs: Array.from(new Set(next.recentSlugs.map(sanitizeSlug).filter(Boolean))).slice(0, 8),
    recentQueries: Array.from(new Set(next.recentQueries.map(sanitizeQuery).filter(Boolean))).slice(0, 5),
    categoryScores: topCategories,
    bookmarks: Array.from(new Set(next.bookmarks.map(sanitizeSlug).filter(Boolean))).slice(0, 16),
    compareSlugs: Array.from(new Set(next.compareSlugs.map(sanitizeSlug).filter(Boolean))).slice(0, 3),
  };

  const cookiePayload = JSON.stringify({
    visitCount: compact.visitCount,
    lastVisitDay: compact.lastVisitDay,
    recentSlugs: compact.recentSlugs.slice(0, 6),
    recentQueries: compact.recentQueries.slice(0, 4),
    categoryScores: compact.categoryScores,
    bookmarks: compact.bookmarks.slice(0, 12),
  });

  writeRawCookie(TASTE_COOKIE_NAME, cookiePayload, 60 * 60 * 24 * 90);
  writeRawCookie(COMPARE_COOKIE_NAME, compact.compareSlugs.join(','), 60 * 60 * 24 * 14);

  try {
    window.localStorage.setItem(TASTE_COOKIE_NAME, JSON.stringify(compact));
  } catch {
    // ignore storage quota errors
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(ENGAGEMENT_EVENT_NAME));
  }

  return compact;
}

export function recordSiteVisit(): TasteGraphState {
  const current = readTasteGraph();
  const today = new Date().toISOString().slice(0, 10);
  if (current.lastVisitDay === today && current.visitCount > 0) {
    return current;
  }
  // Gently decay older category weights on new day visits so feed adapts to current research
  const decayed: Record<string, number> = {};
  for (const [k, v] of Object.entries(current.categoryScores)) {
    const nextVal = Math.round(v * 0.85 * 10) / 10;
    if (nextVal >= 0.4) decayed[k] = nextVal;
  }
  return saveTasteGraph({
    ...current,
    visitCount: current.visitCount + 1,
    lastVisitDay: today,
    categoryScores: decayed,
  });
}

export function recordProfileVisit(slug: string, category?: string): TasteGraphState {
  const cleanSlug = sanitizeSlug(slug);
  if (!cleanSlug) return readTasteGraph();
  const current = recordSiteVisit();
  const nextCategories = { ...current.categoryScores };
  if (category) {
    const cleanCat = sanitizeSlug(category);
    if (cleanCat) {
      nextCategories[cleanCat] = Math.min(20, (nextCategories[cleanCat] || 0) + 2.5);
    }
  }
  return saveTasteGraph({
    ...current,
    recentSlugs: [cleanSlug, ...current.recentSlugs.filter((s) => s !== cleanSlug)].slice(0, 8),
    categoryScores: nextCategories,
  });
}

export function recordCategoryInterest(category: string, boost = 2): TasteGraphState {
  const cleanCat = sanitizeSlug(category);
  if (!cleanCat) return readTasteGraph();
  const current = recordSiteVisit();
  return saveTasteGraph({
    ...current,
    categoryScores: {
      ...current.categoryScores,
      [cleanCat]: Math.min(20, (current.categoryScores[cleanCat] || 0) + boost),
    },
  });
}

export function recordSearchIntent(query: string, matchedCategory?: string): TasteGraphState {
  const cleanQ = sanitizeQuery(query);
  if (cleanQ.length < 2) return readTasteGraph();
  const current = recordSiteVisit();
  const nextCategories = { ...current.categoryScores };
  if (matchedCategory) {
    const cleanCat = sanitizeSlug(matchedCategory);
    if (cleanCat) {
      nextCategories[cleanCat] = Math.min(20, (nextCategories[cleanCat] || 0) + 2);
    }
  }
  return saveTasteGraph({
    ...current,
    recentQueries: [
      cleanQ,
      ...current.recentQueries.filter((q) => q.toLowerCase() !== cleanQ.toLowerCase()),
    ].slice(0, 5),
    categoryScores: nextCategories,
  });
}

export function toggleBookmarkLocal(slug: string, category?: string): {
  saved: boolean;
  state: TasteGraphState;
} {
  const cleanSlug = sanitizeSlug(slug);
  const current = readTasteGraph();
  if (!cleanSlug) return { saved: false, state: current };
  const exists = current.bookmarks.includes(cleanSlug);
  const nextBookmarks = exists
    ? current.bookmarks.filter((s) => s !== cleanSlug)
    : [cleanSlug, ...current.bookmarks].slice(0, 16);
  const nextCategories = { ...current.categoryScores };
  if (!exists && category) {
    const cleanCat = sanitizeSlug(category);
    if (cleanCat) {
      nextCategories[cleanCat] = Math.min(20, (nextCategories[cleanCat] || 0) + 3);
    }
  }
  const state = saveTasteGraph({
    ...current,
    bookmarks: nextBookmarks,
    categoryScores: nextCategories,
  });
  return { saved: !exists, state };
}

export function toggleCompareLocal(slug: string): {
  pinned: boolean;
  limitReached: boolean;
  state: TasteGraphState;
} {
  const cleanSlug = sanitizeSlug(slug);
  const current = readTasteGraph();
  if (!cleanSlug) return { pinned: false, limitReached: false, state: current };
  const exists = current.compareSlugs.includes(cleanSlug);
  if (exists) {
    const state = saveTasteGraph({
      ...current,
      compareSlugs: current.compareSlugs.filter((s) => s !== cleanSlug),
    });
    return { pinned: false, limitReached: false, state };
  }
  if (current.compareSlugs.length >= 3) {
    // Replace oldest slot cleanly so users never hit a dead-end
    const state = saveTasteGraph({
      ...current,
      compareSlugs: [...current.compareSlugs.slice(1), cleanSlug],
    });
    return { pinned: true, limitReached: true, state };
  }
  const state = saveTasteGraph({
    ...current,
    compareSlugs: [...current.compareSlugs, cleanSlug],
  });
  return { pinned: true, limitReached: false, state };
}

export function clearCompareLocal(): TasteGraphState {
  const current = readTasteGraph();
  return saveTasteGraph({ ...current, compareSlugs: [] });
}

export function mergeServerEngagementIntoLocal(server: {
  bookmarks?: string[];
  recentSlugs?: string[];
  recentQueries?: string[];
  categoryScores?: Record<string, number>;
}): TasteGraphState {
  const local = readTasteGraph();
  const mergedCategories: Record<string, number> = { ...local.categoryScores };
  if (server.categoryScores) {
    for (const [k, v] of Object.entries(server.categoryScores)) {
      mergedCategories[k] = Math.max(mergedCategories[k] || 0, Number(v) || 0);
    }
  }
  return saveTasteGraph({
    ...local,
    bookmarks: Array.from(new Set([...(server.bookmarks || []), ...local.bookmarks])).slice(0, 16),
    recentSlugs: Array.from(new Set([...local.recentSlugs, ...(server.recentSlugs || [])])).slice(0, 8),
    recentQueries: Array.from(
      new Set([...local.recentQueries, ...(server.recentQueries || [])])
    ).slice(0, 5),
    categoryScores: mergedCategories,
  });
}

export function computeReviewerTier(reviewsCount: number, helpfulVotes: number): ReviewerTierInfo {
  const r = Math.max(0, reviewsCount);
  const h = Math.max(0, helpfulVotes);

  if (r >= 10 || (r >= 6 && h >= 20)) {
    return {
      id: 'top_reviewer',
      label: 'Top Reviewer',
      badgeClass: 'bg-light-primary/12 text-light-primary border-light-primary/30',
      nextTierLabel: null,
      progressPct: 100,
      reviewsCount: r,
      helpfulVotes: h,
      hint: 'Top tier unlocked — your reviews guide thousands of buyers.',
    };
  }

  if (r >= 3 || (r >= 1 && h >= 5)) {
    const pct = Math.min(95, Math.round(((r - 3) / 7) * 100));
    return {
      id: 'contributor',
      label: 'Active Contributor',
      badgeClass: 'bg-light-secondary-container text-light-on-secondary-container border-[#00B67A]/35',
      nextTierLabel: 'Top Reviewer (10 reviews)',
      progressPct: Math.max(20, pct),
      reviewsCount: r,
      helpfulVotes: h,
      hint: `${Math.max(1, 10 - r)} more review(s) to reach Top Reviewer.`,
    };
  }

  const pct = Math.min(90, Math.round((r / 3) * 100));
  return {
    id: 'member',
    label: 'Community Member',
    badgeClass: 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant',
    nextTierLabel: 'Active Contributor (3 reviews)',
    progressPct: Math.max(r > 0 ? 33 : 5, pct),
    reviewsCount: r,
    helpfulVotes: h,
    hint:
      r === 0
        ? 'Publish your first review to start building your Reviewer Impact score.'
        : `${Math.max(1, 3 - r)} more review(s) (or 5 helpful votes) to unlock Active Contributor.`,
  };
}

export function resolveVisitorStage(params: {
  isAuthenticated: boolean;
  ownedReviewsCount: number;
  taste: TasteGraphState;
}): VisitorStage {
  if (params.isAuthenticated) {
    return params.ownedReviewsCount > 0 ? 'active_reviewer' : 'registered_new';
  }
  const hasSignals =
    params.taste.visitCount >= 2 ||
    params.taste.recentSlugs.length > 0 ||
    params.taste.recentQueries.length > 0 ||
    params.taste.bookmarks.length > 0 ||
    Object.keys(params.taste.categoryScores).length > 0;
  return hasSignals ? 'repeat_guest' : 'first_visitor';
}

export function getTopInterestCategory(taste: TasteGraphState): CategorySlug | null {
  const sorted = Object.entries(taste.categoryScores).sort((a, b) => b[1] - a[1]);
  return sorted.length > 0 ? (sorted[0][0] as CategorySlug) : null;
}

/**
 * Social-media style hybrid affinity ranker (80% relevance / 20% quality & trending discovery).
 * Pure & deterministic so it runs cleanly in both browser and server contexts.
 */
export function rankProfilesForVisitor(
  profiles: ProductReview[],
  taste: TasteGraphState,
  options?: {
    trendingScores?: Record<string, number>;
    excludeSlugs?: string[];
    boostQuery?: string;
    penalizeRecentlyViewed?: boolean;
  }
): Array<ProductReview & { _matchReason?: string }> {
  const excluded = new Set((options?.excludeSlugs || []).map((s) => s.toLowerCase()));
  const recentSet = new Set(taste.recentSlugs);
  const bookmarkSet = new Set(taste.bookmarks);
  const queryTerms = [
    ...(options?.boostQuery ? [options.boostQuery] : []),
    ...taste.recentQueries,
  ]
    .map((q) => q.toLowerCase().trim())
    .filter((q) => q.length >= 2);

  const maxCatScore = Math.max(1, ...Object.values(taste.categoryScores), 1);
  const trending = options?.trendingScores || {};
  const maxTrend = Math.max(1, ...Object.values(trending), 1);

  const scored = profiles
    .filter((p) => !excluded.has(p.slug.toLowerCase()))
    .map((p) => {
      const catWeight = (taste.categoryScores[p.category] || 0) / maxCatScore; // 0..1
      const hay = `${p.name} ${p.slug} ${p.subCategory} ${p.categoryLabel} ${p.bestFor} ${p.summary}`.toLowerCase();

      let matchedTerm = '';
      let queryScore = 0;
      for (let i = 0; i < queryTerms.length; i++) {
        const term = queryTerms[i];
        const tokens = term.split(/\s+/).filter((t) => t.length >= 2);
        if (hay.includes(term)) {
          queryScore = Math.max(queryScore, i === 0 ? 1.0 : 0.75);
          matchedTerm = matchedTerm || term;
        } else if (tokens.length > 1 && tokens.some((t) => hay.includes(t))) {
          queryScore = Math.max(queryScore, 0.45);
          matchedTerm = matchedTerm || term;
        }
      }

      const qualityNorm = Math.min(1, p.editorialScore / 10);
      const socialNorm = Math.min(1, Math.log10(Math.max(1, p.userReviewCount + 1)) / 3.6);
      const trendNorm = (trending[p.slug] || 0) / maxTrend;
      const viewedPenalty =
        options?.penalizeRecentlyViewed && recentSet.has(p.slug) ? 0.35 : 0;
      const bookmarkBonus = bookmarkSet.has(p.slug) ? 0.12 : 0;

      // Deterministic lightweight exploration jitter based on slug characters (0..0.05)
      let hash = 0;
      for (let i = 0; i < p.slug.length; i++) hash = (hash * 31 + p.slug.charCodeAt(i)) % 97;
      const exploreNoise = (hash / 97) * 0.05;

      const totalScore =
        0.35 * catWeight +
        0.25 * queryScore +
        0.2 * (qualityNorm * 0.65 + socialNorm * 0.35) +
        0.15 * trendNorm +
        bookmarkBonus +
        exploreNoise -
        viewedPenalty;

      let reason: string | undefined;
      if (matchedTerm) {
        reason = `Matches "${matchedTerm}"`;
      } else if (catWeight >= 0.5) {
        reason = `Popular in ${p.categoryLabel}`;
      } else if (trendNorm >= 0.45) {
        reason = 'Trending this week';
      } else if (p.userReviewCount === 0 && p.editorialScore >= 8.2) {
        reason = 'Fresh First Verdict';
      }

      return { profile: p, totalScore, reason };
    });

  scored.sort((a, b) => b.totalScore - a.totalScore || b.profile.editorialScore - a.profile.editorialScore);
  return scored.map((s) => ({ ...s.profile, _matchReason: s.reason }));
}
