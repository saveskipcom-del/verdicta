import { cache } from 'react';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import {
  PRODUCT_REVIEWS,
  type BenchmarkMetric,
  type CategorySlug,
  type ProductReview,
  type ReviewFAQ,
  type UserReview,
} from '@/data/reviews';

interface ProductRow {
  slug: string;
  name: string;
  sub_category: string;
  category: string;
  category_label: string;
  tagline: string;
  summary: string;
  editorial_verdict: string;
  editorial_score: number;
  user_rating: number;
  user_review_count: number;
  starting_price: string;
  starting_price_numeric: number;
  has_free_tier: number;
  is_open_source: number;
  platforms: string;
  best_for: string;
  website_url: string;
  affiliate_url?: string | null;
  website_domain: string;
  updated_at: string;
  updated_iso: string;
  badge: string | null;
  featured: number;
  claimed?: number;
  read_time: string;
  author_json: string;
  hero_image_url: string;
  hero_image_alt: string;
  pros_json: string;
  cons_json: string;
  benchmarks_json: string;
  pricing_tiers_json: string;
  long_form_sections_json: string;
  faqs_json: string;
  primary_competitor_slug: string;
  schema_category: string;
}

interface UserReviewRow {
  id: string;
  product_slug: string;
  title?: string | null;
  author: string;
  role: string;
  rating: number;
  date: string;
  experience_date?: string | null;
  verified: number;
  comment: string;
  pros?: string | null;
  cons?: string | null;
  recommended?: number | null;
  helpful_count?: number;
  status?: string;
  reply_text?: string | null;
  reply_author?: string | null;
  reply_date?: string | null;
  flags_count?: number;
  reviewer_hash?: string | null;
  updated_at?: string | null;
  created_at?: string;
}

export interface ReviewerProfile {
  displayName: string;
  roleTitle: string;
}

export interface MyReviewItem extends UserReview {
  productSlug: string;
  productName: string;
  websiteDomain: string;
}

export interface ReviewFlagRow {
  id: string;
  review_id: string;
  reason: string;
  details: string | null;
  status: string;
  created_at: string;
}

export interface SubmissionRow {
  id: string;
  product_name: string;
  website_url: string;
  category: string;
  notes: string | null;
  status: string;
  created_at: string;
}

export interface AuditLogRow {
  id: string;
  action: string;
  target_id: string | null;
  actor: string;
  ip_hash: string | null;
  details_json: string | null;
  created_at: string;
}

export interface SubscriberRow {
  id: string;
  email: string;
  focus_category: string;
  created_at: string;
}

export interface RateLimitRow {
  key: string;
  count: number;
  reset_at: number;
}

export interface PlatformStats {
  productsCount: number;
  userReviewsCount: number;
  submissionsCount: number;
  subscribersCount: number;
  helpfulVotesCount: number;
  rateLimitsCount: number;
}

export interface AdminProductInput {
  slug: string;
  name: string;
  subCategory: string;
  category: CategorySlug;
  categoryLabel: string;
  tagline: string;
  summary: string;
  editorialVerdict: string;
  editorialScore: number;
  startingPrice: string;
  startingPriceNumeric: number;
  hasFreeTier: boolean;
  isOpenSource: boolean;
  platforms: string;
  bestFor: string;
  websiteUrl: string;
  affiliateUrl?: string;
  badge?: string;
  featured: boolean;
  claimed?: boolean;
  readTime: string;
  heroImageUrl: string;
  heroImageAlt: string;
  pros: string[];
  cons: string[];
  benchmarks: BenchmarkMetric[];
  pricingTiers: { name: string; price: string; notes: string }[];
  longFormSections: { heading: string; body: string }[];
  faqs: ReviewFAQ[];
  primaryCompetitorSlug: string;
  schemaCategory: string;
}

export async function getD1Database(): Promise<D1Database | null> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    return env?.DB ?? null;
  } catch {
    return null;
  }
}

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapProductRow(row: ProductRow, reviews: UserReview[]): ProductReview {
  return {
    slug: row.slug,
    name: row.name,
    subCategory: row.sub_category,
    category: row.category as CategorySlug,
    categoryLabel: row.category_label,
    tagline: row.tagline,
    summary: row.summary,
    editorialVerdict: row.editorial_verdict,
    editorialScore: Number(row.editorial_score),
    userRating: Number(row.user_rating),
    userReviewCount: Number(row.user_review_count),
    startingPrice: row.starting_price,
    startingPriceNumeric: Number(row.starting_price_numeric),
    hasFreeTier: Boolean(row.has_free_tier),
    isOpenSource: Boolean(row.is_open_source),
    platforms: row.platforms,
    bestFor: row.best_for,
    websiteUrl: row.website_url,
    affiliateUrl: row.affiliate_url || undefined,
    websiteDomain: row.website_domain,
    updatedAt: row.updated_at,
    updatedIso: row.updated_iso,
    badge: row.badge ?? undefined,
    featured: Boolean(row.featured),
    claimed: Boolean(row.claimed),
    readTime: row.read_time,
    author: safeJsonParse(row.author_json, {
      name: 'Verdicta Editorial Lab',
      role: 'Staff Analyst',
      avatarUrl: '',
      testDuration: '30-day benchmark',
    }),
    heroImageUrl: row.hero_image_url,
    heroImageAlt: row.hero_image_alt,
    pros: safeJsonParse<string[]>(row.pros_json, []),
    cons: safeJsonParse<string[]>(row.cons_json, []),
    benchmarks: safeJsonParse<BenchmarkMetric[]>(row.benchmarks_json, []),
    pricingTiers: safeJsonParse<{ name: string; price: string; notes: string }[]>(
      row.pricing_tiers_json,
      []
    ),
    longFormSections: safeJsonParse<{ heading: string; body: string }[]>(
      row.long_form_sections_json,
      []
    ),
    faqs: safeJsonParse<ReviewFAQ[]>(row.faqs_json, []),
    userReviews: reviews,
    primaryCompetitorSlug: row.primary_competitor_slug,
    schemaCategory: row.schema_category,
  };
}

function mapUserReviewRow(row: UserReviewRow): UserReview {
  return {
    id: row.id,
    title: row.title ?? undefined,
    author: row.author,
    role: row.role,
    rating: Number(row.rating),
    date: row.date,
    experienceDate: row.experience_date ?? undefined,
    verified: Boolean(row.verified),
    comment: row.comment,
    pros: row.pros ?? undefined,
    cons: row.cons ?? undefined,
    recommended:
      row.recommended === undefined || row.recommended === null
        ? true
        : Boolean(row.recommended),
    helpfulCount: Number(row.helpful_count ?? 0),
    status: row.status ?? 'published',
    replyText: row.reply_text ?? undefined,
    replyAuthor: row.reply_author ?? undefined,
    replyDate: row.reply_date ?? undefined,
    flagsCount: Number(row.flags_count ?? 0),
    updatedAt: row.updated_at ?? undefined,
  };
}

export const getAllProductSummariesFromD1 = cache(async (): Promise<ProductReview[]> => {
  const db = await getD1Database();
  if (!db) return PRODUCT_REVIEWS;

  try {
    const productsRes = await db
      .prepare('SELECT * FROM products ORDER BY featured DESC, editorial_score DESC')
      .all<ProductRow>();

    const productRows = productsRes.results || [];
    if (productRows.length === 0) return PRODUCT_REVIEWS;

    return productRows.map((row) => mapProductRow(row, []));
  } catch (err) {
    console.error(
      JSON.stringify({
        message: 'D1 getAllProductSummariesFromD1 failed, using static fallback',
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return PRODUCT_REVIEWS;
  }
});

export const getCategoryProductsFromD1 = cache(
  async (category: CategorySlug): Promise<ProductReview[]> => {
    const db = await getD1Database();
    if (!db) return PRODUCT_REVIEWS.filter((r) => r.category === category);

    try {
      const productsRes = await db
        .prepare('SELECT * FROM products WHERE category = ? ORDER BY editorial_score DESC')
        .bind(category)
        .all<ProductRow>();

      const rows = productsRes.results || [];
      return rows.map((row) => mapProductRow(row, []));
    } catch (err) {
      console.error(
        JSON.stringify({
          message: 'D1 getCategoryProductsFromD1 failed, using static fallback',
          category,
          error: err instanceof Error ? err.message : String(err),
        })
      );
      return PRODUCT_REVIEWS.filter((r) => r.category === category);
    }
  }
);

export const getCategoryAlternativesFromD1 = cache(
  async (
    category: CategorySlug,
    excludeSlug: string,
    limit = 3
  ): Promise<ProductReview[]> => {
    const db = await getD1Database();
    if (!db) {
      return PRODUCT_REVIEWS.filter(
        (r) => r.category === category && r.slug !== excludeSlug
      ).slice(0, limit);
    }

    try {
      const res = await db
        .prepare(
          'SELECT * FROM products WHERE category = ? AND slug != ? ORDER BY editorial_score DESC LIMIT ?'
        )
        .bind(category, excludeSlug, limit)
        .all<ProductRow>();

      return (res.results || []).map((row) => mapProductRow(row, []));
    } catch {
      return PRODUCT_REVIEWS.filter(
        (r) => r.category === category && r.slug !== excludeSlug
      ).slice(0, limit);
    }
  }
);

export const getAllReviewsFromD1 = cache(async (): Promise<ProductReview[]> => {
  const db = await getD1Database();
  if (!db) return PRODUCT_REVIEWS;

  try {
    const [productsRes, reviewsRes] = await db.batch([
      db.prepare('SELECT * FROM products ORDER BY featured DESC, editorial_score DESC'),
      db.prepare(
        "SELECT * FROM user_reviews WHERE status = 'published' OR status IS NULL ORDER BY helpful_count DESC, created_at DESC"
      ),
    ]);

    const productRows = (productsRes.results || []) as unknown as ProductRow[];
    if (productRows.length === 0) return PRODUCT_REVIEWS;

    const reviewRows = (reviewsRes.results || []) as unknown as UserReviewRow[];
    const reviewsBySlug = new Map<string, UserReview[]>();
    for (const ur of reviewRows) {
      const list = reviewsBySlug.get(ur.product_slug) || [];
      list.push(mapUserReviewRow(ur));
      reviewsBySlug.set(ur.product_slug, list);
    }

    return productRows.map((row) => mapProductRow(row, reviewsBySlug.get(row.slug) || []));
  } catch (err) {
    console.error(
      JSON.stringify({
        message: 'D1 getAllReviewsFromD1 failed, using static fallback',
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return PRODUCT_REVIEWS;
  }
});

export const getReviewBySlugFromD1 = cache(
  async (slug: string): Promise<ProductReview | undefined> => {
    const db = await getD1Database();
    if (!db) return PRODUCT_REVIEWS.find((r) => r.slug === slug);

    try {
      const [productRes, reviewsRes] = await db.batch([
        db.prepare('SELECT * FROM products WHERE slug = ? LIMIT 1').bind(slug),
        db
          .prepare(
            "SELECT * FROM user_reviews WHERE product_slug = ? AND (status = 'published' OR status IS NULL) ORDER BY helpful_count DESC, created_at DESC"
          )
          .bind(slug),
      ]);

      const row = (productRes.results?.[0] ?? null) as unknown as ProductRow | null;
      if (!row) return undefined;

      const userReviews = ((reviewsRes.results || []) as unknown as UserReviewRow[]).map(
        mapUserReviewRow
      );
      return mapProductRow(row, userReviews);
    } catch (err) {
      console.error(
        JSON.stringify({
          message: 'D1 getReviewBySlugFromD1 failed, using static fallback',
          slug,
          error: err instanceof Error ? err.message : String(err),
        })
      );
      return PRODUCT_REVIEWS.find((r) => r.slug === slug);
    }
  }
);

export const getReviewByDomainOrSlugFromD1 = cache(
  async (domainOrSlug: string): Promise<ProductReview | undefined> => {
    const normalized = domainOrSlug.trim().toLowerCase().replace(/^www\./, '');
    const fallbackMatch = () =>
      PRODUCT_REVIEWS.find(
        (r) =>
          r.websiteDomain.toLowerCase() === normalized ||
          r.slug.toLowerCase() === normalized ||
          r.websiteDomain.toLowerCase().replace(/\./g, '-') === normalized
      );

    const db = await getD1Database();
    if (!db) return fallbackMatch();

    try {
      // Try indexed COLLATE NOCASE columns first, then fallback to hyphenated domain match
      let row = await db
        .prepare(
          'SELECT * FROM products WHERE website_domain = ? COLLATE NOCASE OR slug = ? COLLATE NOCASE LIMIT 1'
        )
        .bind(normalized, normalized)
        .first<ProductRow>();

      if (!row && normalized.includes('-')) {
        row = await db
          .prepare(
            "SELECT * FROM products WHERE LOWER(REPLACE(website_domain, '.', '-')) = ? LIMIT 1"
          )
          .bind(normalized)
          .first<ProductRow>();
      }

      if (!row) return undefined;

      const reviewsRes = await db
        .prepare(
          "SELECT * FROM user_reviews WHERE product_slug = ? AND (status = 'published' OR status IS NULL) ORDER BY helpful_count DESC, created_at DESC"
        )
        .bind(row.slug)
        .all<UserReviewRow>();

      const userReviews = (reviewsRes.results || []).map(mapUserReviewRow);
      return mapProductRow(row, userReviews);
    } catch (err) {
      console.error(
        JSON.stringify({
          message: 'D1 getReviewByDomainOrSlugFromD1 failed, using static fallback',
          domainOrSlug: normalized,
          error: err instanceof Error ? err.message : String(err),
        })
      );
      return fallbackMatch();
    }
  }
);

export async function searchReviewsFromD1(query: string): Promise<ProductReview[]> {
  const all = await getAllProductSummariesFromD1();
  const q = query.trim().toLowerCase();
  if (!q) return all;
  return all.filter(
    (r) =>
      r.name.toLowerCase().includes(q) ||
      r.slug.toLowerCase().includes(q) ||
      r.websiteDomain.toLowerCase().includes(q) ||
      r.tagline.toLowerCase().includes(q) ||
      r.subCategory.toLowerCase().includes(q) ||
      r.categoryLabel.toLowerCase().includes(q) ||
      r.summary.toLowerCase().includes(q) ||
      r.bestFor.toLowerCase().includes(q) ||
      r.pros.some((p) => p.toLowerCase().includes(q))
  );
}

export async function insertUserReviewInD1(input: {
  productSlug: string;
  title?: string;
  author: string;
  role: string;
  rating: number;
  experienceDate?: string;
  pros?: string;
  cons?: string;
  recommended?: boolean;
  reviewerHash?: string;
  comment: string;
}): Promise<{ review: UserReview; persisted: boolean }> {
  const id = `rev-${crypto.randomUUID()}`;
  const formattedDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const clampedRating = Math.round(Math.min(5, Math.max(1, Number(input.rating))) * 2) / 2;
  const recommendedFlag = input.recommended === false ? false : true;

  const review: UserReview = {
    id,
    title: input.title?.trim() || undefined,
    author: input.author,
    role: input.role || 'Verified User',
    rating: clampedRating,
    date: formattedDate,
    experienceDate: input.experienceDate?.trim() || undefined,
    verified: true,
    comment: input.comment,
    pros: input.pros?.trim() || undefined,
    cons: input.cons?.trim() || undefined,
    recommended: recommendedFlag,
    helpfulCount: 0,
    status: 'published',
    flagsCount: 0,
  };

  const db = await getD1Database();
  if (!db) {
    return { review, persisted: false };
  }

  const product = await db
    .prepare('SELECT slug, user_rating, user_review_count FROM products WHERE slug = ? LIMIT 1')
    .bind(input.productSlug)
    .first<{ slug: string; user_rating: number; user_review_count: number }>();

  if (!product) {
    throw new Error(`Product "${input.productSlug}" not found`);
  }

  const oldCount = Number(product.user_review_count) || 0;
  const oldAvg = Number(product.user_rating) || review.rating;
  const newCount = oldCount + 1;
  const newAvg = Number(((oldAvg * oldCount + review.rating) / newCount).toFixed(2));

  const statements = [
    db
      .prepare(
        "INSERT INTO user_reviews (id, product_slug, title, author, role, rating, date, experience_date, verified, comment, pros, cons, recommended, reviewer_hash, helpful_count, status, flags_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, 0, 'published', 0)"
      )
      .bind(
        review.id,
        input.productSlug,
        review.title || null,
        review.author,
        review.role,
        review.rating,
        review.date,
        review.experienceDate || null,
        review.comment,
        review.pros || null,
        review.cons || null,
        recommendedFlag ? 1 : 0,
        input.reviewerHash || null
      ),
    db
      .prepare('UPDATE products SET user_review_count = ?, user_rating = ? WHERE slug = ?')
      .bind(newCount, newAvg, input.productSlug),
  ];

  if (input.reviewerHash) {
    statements.push(
      db
        .prepare(
          "INSERT INTO reviewer_profiles (reviewer_hash, display_name, role_title, updated_at) VALUES (?, ?, ?, datetime('now')) ON CONFLICT(reviewer_hash) DO UPDATE SET display_name = excluded.display_name, role_title = excluded.role_title, updated_at = datetime('now')"
        )
        .bind(input.reviewerHash, review.author, review.role)
    );
  }

  await db.batch(statements);

  return { review, persisted: true };
}

export async function flagReviewInD1(params: {
  reviewId: string;
  reason: string;
  details?: string;
  reporterHash: string;
}): Promise<{ flagsCount: number; alreadyFlagged: boolean }> {
  const db = await getD1Database();
  if (!db) {
    return { flagsCount: 1, alreadyFlagged: false };
  }

  const existingRev = await db
    .prepare('SELECT id, flags_count FROM user_reviews WHERE id = ? LIMIT 1')
    .bind(params.reviewId)
    .first<{ id: string; flags_count: number }>();

  if (!existingRev) {
    throw new Error('Review not found');
  }

  const existingFlag = await db
    .prepare('SELECT id FROM review_flags WHERE review_id = ? AND reporter_hash = ? LIMIT 1')
    .bind(params.reviewId, params.reporterHash)
    .first<{ id: string }>();

  if (existingFlag) {
    return {
      flagsCount: Number(existingRev.flags_count ?? 1),
      alreadyFlagged: true,
    };
  }

  const nextFlags = Number(existingRev.flags_count ?? 0) + 1;
  await db.batch([
    db
      .prepare(
        "INSERT INTO review_flags (id, review_id, reason, details, reporter_hash, status) VALUES (?, ?, ?, ?, ?, 'open')"
      )
      .bind(
        `flg-${crypto.randomUUID()}`,
        params.reviewId,
        params.reason,
        params.details || null,
        params.reporterHash
      ),
    db
      .prepare('UPDATE user_reviews SET flags_count = ? WHERE id = ?')
      .bind(nextFlags, params.reviewId),
  ]);

  return { flagsCount: nextFlags, alreadyFlagged: false };
}

export async function replyToReviewInD1(
  reviewId: string,
  replyText: string | null,
  replyAuthor: string | null
): Promise<void> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');

  if (!replyText) {
    await db
      .prepare('UPDATE user_reviews SET reply_text = NULL, reply_author = NULL, reply_date = NULL WHERE id = ?')
      .bind(reviewId)
      .run();
    return;
  }

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  await db
    .prepare('UPDATE user_reviews SET reply_text = ?, reply_author = ?, reply_date = ? WHERE id = ?')
    .bind(replyText, replyAuthor || 'Editorial & Profile Team', formattedDate, reviewId)
    .run();
}

export async function dismissReviewFlagsInD1(reviewId: string): Promise<void> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');
  await db.batch([
    db.prepare("UPDATE review_flags SET status = 'dismissed' WHERE review_id = ?").bind(reviewId),
    db.prepare('UPDATE user_reviews SET flags_count = 0 WHERE id = ?').bind(reviewId),
  ]);
}

export async function insertProductSubmissionInD1(input: {
  productName: string;
  websiteUrl: string;
  category: string;
  notes: string;
}): Promise<{ id: string; persisted: boolean }> {
  const id = `sub-${crypto.randomUUID()}`;
  const db = await getD1Database();
  if (!db) {
    return { id, persisted: false };
  }

  await db
    .prepare(
      'INSERT INTO product_submissions (id, product_name, website_url, category, notes, status) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .bind(id, input.productName, input.websiteUrl, input.category, input.notes || '', 'queued')
    .run();

  return { id, persisted: true };
}

export async function voteHelpfulReviewInD1(
  reviewId: string,
  voterHash: string,
  fallbackVoterHash?: string
): Promise<{ helpfulCount: number; voted: boolean; alreadyVoted: boolean }> {
  const db = await getD1Database();
  if (!db) {
    return { helpfulCount: 1, voted: true, alreadyVoted: false };
  }

  const existingReview = await db
    .prepare('SELECT id, helpful_count FROM user_reviews WHERE id = ? LIMIT 1')
    .bind(reviewId)
    .first<{ id: string; helpful_count: number }>();

  if (!existingReview) {
    throw new Error('Review not found');
  }

  const existingVote = await db
    .prepare(
      fallbackVoterHash && fallbackVoterHash !== voterHash
        ? 'SELECT id FROM review_votes WHERE review_id = ? AND voter_hash IN (?, ?) LIMIT 1'
        : 'SELECT id FROM review_votes WHERE review_id = ? AND voter_hash = ? LIMIT 1'
    )
    .bind(...(fallbackVoterHash && fallbackVoterHash !== voterHash ? [reviewId, voterHash, fallbackVoterHash] : [reviewId, voterHash]))
    .first<{ id: string }>();

  const currentCount = Number(existingReview.helpful_count ?? 0);

  if (existingVote) {
    const nextCount = Math.max(0, currentCount - 1);
    await db.batch([
      db.prepare('DELETE FROM review_votes WHERE id = ?').bind(existingVote.id),
      db.prepare('UPDATE user_reviews SET helpful_count = ? WHERE id = ?').bind(nextCount, reviewId),
    ]);
    return {
      helpfulCount: nextCount,
      voted: false,
      alreadyVoted: false,
    };
  }

  const nextCount = currentCount + 1;
  await db.batch([
    db
      .prepare('INSERT INTO review_votes (id, review_id, voter_hash) VALUES (?, ?, ?)')
      .bind(`vote-${crypto.randomUUID()}`, reviewId, voterHash),
    db
      .prepare('UPDATE user_reviews SET helpful_count = ? WHERE id = ?')
      .bind(nextCount, reviewId),
  ]);

  return { helpfulCount: nextCount, voted: true, alreadyVoted: false };
}

export async function subscribeNewsletterInD1(
  email: string,
  focusCategory: string
): Promise<{ status: 'subscribed' | 'already_subscribed'; persisted: boolean }> {
  const db = await getD1Database();
  if (!db) return { status: 'subscribed', persisted: false };

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await db
    .prepare('SELECT id FROM subscribers WHERE email = ? LIMIT 1')
    .bind(normalizedEmail)
    .first<{ id: string }>();

  if (existing) {
    return { status: 'already_subscribed', persisted: true };
  }

  await db
    .prepare('INSERT INTO subscribers (id, email, focus_category) VALUES (?, ?, ?)')
    .bind(`subscr-${crypto.randomUUID()}`, normalizedEmail, focusCategory || 'all')
    .run();

  return { status: 'subscribed', persisted: true };
}

export async function getPlatformStatsFromD1(): Promise<PlatformStats> {
  const db = await getD1Database();
  if (!db) {
    return {
      productsCount: PRODUCT_REVIEWS.length,
      userReviewsCount: PRODUCT_REVIEWS.reduce((s, r) => s + r.userReviews.length, 0),
      submissionsCount: 0,
      subscribersCount: 0,
      helpfulVotesCount: 0,
      rateLimitsCount: 0,
    };
  }

  try {
    const [p, ur, sub, subs, votes, rl] = await db.batch([
      db.prepare('SELECT COUNT(*) as c FROM products'),
      db.prepare('SELECT COUNT(*) as c FROM user_reviews'),
      db.prepare('SELECT COUNT(*) as c FROM product_submissions'),
      db.prepare('SELECT COUNT(*) as c FROM subscribers'),
      db.prepare('SELECT COUNT(*) as c FROM review_votes'),
      db.prepare('SELECT COUNT(*) as c FROM rate_limits'),
    ]);
    return {
      productsCount: Number((p.results?.[0] as { c: number } | undefined)?.c ?? 0),
      userReviewsCount: Number((ur.results?.[0] as { c: number } | undefined)?.c ?? 0),
      submissionsCount: Number((sub.results?.[0] as { c: number } | undefined)?.c ?? 0),
      subscribersCount: Number((subs.results?.[0] as { c: number } | undefined)?.c ?? 0),
      helpfulVotesCount: Number((votes.results?.[0] as { c: number } | undefined)?.c ?? 0),
      rateLimitsCount: Number((rl.results?.[0] as { c: number } | undefined)?.c ?? 0),
    };
  } catch {
    return {
      productsCount: PRODUCT_REVIEWS.length,
      userReviewsCount: PRODUCT_REVIEWS.reduce((s, r) => s + r.userReviews.length, 0),
      submissionsCount: 0,
      subscribersCount: 0,
      helpfulVotesCount: 0,
      rateLimitsCount: 0,
    };
  }
}

export async function getAdminDashboardDataFromD1(): Promise<{
  stats: PlatformStats;
  products: ProductReview[];
  recentReviews: (UserReview & { productSlug: string })[];
  reviewFlags: ReviewFlagRow[];
  submissions: SubmissionRow[];
  subscribers: SubscriberRow[];
  rateLimits: RateLimitRow[];
  auditLogs: AuditLogRow[];
}> {
  const db = await getD1Database();
  if (!db) {
    return {
      stats: await getPlatformStatsFromD1(),
      products: PRODUCT_REVIEWS,
      recentReviews: [],
      reviewFlags: [],
      submissions: [],
      subscribers: [],
      rateLimits: [],
      auditLogs: [],
    };
  }

  const [
    productsRes,
    revRes,
    revCountRes,
    subRes,
    subsRes,
    votesCountRes,
    rlRes,
    audRes,
    flagsRes,
  ] = await db.batch([
    db.prepare('SELECT * FROM products ORDER BY featured DESC, editorial_score DESC'),
    db.prepare('SELECT * FROM user_reviews ORDER BY flags_count DESC, created_at DESC LIMIT 120'),
    db.prepare('SELECT COUNT(*) as c FROM user_reviews'),
    db.prepare('SELECT * FROM product_submissions ORDER BY created_at DESC LIMIT 100'),
    db.prepare('SELECT * FROM subscribers ORDER BY created_at DESC LIMIT 200'),
    db.prepare('SELECT COUNT(*) as c FROM review_votes'),
    db.prepare('SELECT * FROM rate_limits ORDER BY reset_at DESC LIMIT 50'),
    db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 60'),
    db.prepare("SELECT * FROM review_flags WHERE status = 'open' ORDER BY created_at DESC LIMIT 100"),
  ]);

  const productRows = (productsRes.results || []) as unknown as ProductRow[];
  const products = productRows.map((row) => mapProductRow(row, []));
  const recentReviews = ((revRes.results || []) as unknown as UserReviewRow[]).map((r) => ({
    ...mapUserReviewRow(r),
    productSlug: r.product_slug,
  }));
  const reviewFlags = (flagsRes.results || []) as unknown as ReviewFlagRow[];
  const submissions = (subRes.results || []) as unknown as SubmissionRow[];
  const subscribers = (subsRes.results || []) as unknown as SubscriberRow[];
  const rateLimits = (rlRes.results || []) as unknown as RateLimitRow[];
  const auditLogs = (audRes.results || []) as unknown as AuditLogRow[];

  const stats: PlatformStats = {
    productsCount: products.length,
    userReviewsCount: Number((revCountRes.results?.[0] as { c: number } | undefined)?.c ?? recentReviews.length),
    submissionsCount: submissions.length,
    subscribersCount: subscribers.length,
    helpfulVotesCount: Number((votesCountRes.results?.[0] as { c: number } | undefined)?.c ?? 0),
    rateLimitsCount: rateLimits.length,
  };

  return {
    stats,
    products,
    recentReviews,
    reviewFlags,
    submissions,
    subscribers,
    rateLimits,
    auditLogs,
  };
}

export async function upsertProductInD1(
  input: AdminProductInput,
  mode: 'create' | 'update'
): Promise<ProductReview> {
  const db = await getD1Database();
  if (!db) {
    throw new Error('Cloudflare D1 binding unavailable');
  }

  const now = new Date();
  const updatedAt = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(now);
  const updatedIso = now.toISOString().slice(0, 10);

  let websiteDomain = input.websiteUrl;
  try {
    websiteDomain = new URL(input.websiteUrl).hostname.replace(/^www\./, '');
  } catch {
    // fallback to raw
  }

  const defaultAuthor = {
    name: 'Elena Vance',
    role: 'Senior Editorial Analyst',
    avatarUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrDPHFfItXCj8X7nBcw4G21TaALPkX-62n_woG5zarckFEfgMB7BSPOBQRKwjGEI5YNtjHk-J7Nc2Y4_4aVrjd89ji7nk3p26y9wPtXhppQNm2zX3TK46OXljGfw3DLFSU-PGASXNW4FAXnlektHJinMn13I8ic1KA0DlFd0e7RZXA6QtMy5C02Vvt3H7AHvHfPwjv5d1Kc9nhXbpIn0NMmuqV4qtPZQRmMmgM0nA3aoY_YRrUcSmfQn1v-3-1v5',
    testDuration: '30-day lab verification',
  };

  if (mode === 'create') {
    const existing = await db
      .prepare('SELECT slug FROM products WHERE slug = ? LIMIT 1')
      .bind(input.slug)
      .first<{ slug: string }>();
    if (existing) {
      throw new Error(`Product slug "${input.slug}" already exists.`);
    }

    await db
      .prepare(
        `INSERT INTO products (
          slug, name, sub_category, category, category_label, tagline, summary, editorial_verdict,
          editorial_score, user_rating, user_review_count, starting_price, starting_price_numeric,
          has_free_tier, is_open_source, platforms, best_for, website_url, website_domain,
          updated_at, updated_iso, badge, featured, read_time, author_json,
          hero_image_url, hero_image_alt, pros_json, cons_json, benchmarks_json,
          pricing_tiers_json, long_form_sections_json, faqs_json, primary_competitor_slug, schema_category, affiliate_url, claimed
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        input.slug,
        input.name,
        input.subCategory,
        input.category,
        input.categoryLabel,
        input.tagline,
        input.summary,
        input.editorialVerdict,
        input.editorialScore,
        5.0,
        0,
        input.startingPrice,
        input.startingPriceNumeric,
        input.hasFreeTier ? 1 : 0,
        input.isOpenSource ? 1 : 0,
        input.platforms,
        input.bestFor,
        input.websiteUrl,
        websiteDomain,
        updatedAt,
        updatedIso,
        input.badge || null,
        input.featured ? 1 : 0,
        input.readTime,
        JSON.stringify(defaultAuthor),
        input.heroImageUrl,
        input.heroImageAlt,
        JSON.stringify(input.pros),
        JSON.stringify(input.cons),
        JSON.stringify(input.benchmarks),
        JSON.stringify(input.pricingTiers),
        JSON.stringify(input.longFormSections),
        JSON.stringify(input.faqs),
        input.primaryCompetitorSlug,
        input.schemaCategory,
        input.affiliateUrl || null,
        input.claimed ? 1 : 0
      )
      .run();
  } else {
    await db
      .prepare(
        `UPDATE products SET
          name = ?, sub_category = ?, category = ?, category_label = ?, tagline = ?, summary = ?,
          editorial_verdict = ?, editorial_score = ?, starting_price = ?, starting_price_numeric = ?,
          has_free_tier = ?, is_open_source = ?, platforms = ?, best_for = ?, website_url = ?,
          website_domain = ?, updated_at = ?, updated_iso = ?, badge = ?, featured = ?, read_time = ?,
          hero_image_url = ?, hero_image_alt = ?, pros_json = ?, cons_json = ?, benchmarks_json = ?,
          pricing_tiers_json = ?, long_form_sections_json = ?, faqs_json = ?,
          primary_competitor_slug = ?, schema_category = ?, affiliate_url = ?, claimed = ?
        WHERE slug = ?`
      )
      .bind(
        input.name,
        input.subCategory,
        input.category,
        input.categoryLabel,
        input.tagline,
        input.summary,
        input.editorialVerdict,
        input.editorialScore,
        input.startingPrice,
        input.startingPriceNumeric,
        input.hasFreeTier ? 1 : 0,
        input.isOpenSource ? 1 : 0,
        input.platforms,
        input.bestFor,
        input.websiteUrl,
        websiteDomain,
        updatedAt,
        updatedIso,
        input.badge || null,
        input.featured ? 1 : 0,
        input.readTime,
        input.heroImageUrl,
        input.heroImageAlt,
        JSON.stringify(input.pros),
        JSON.stringify(input.cons),
        JSON.stringify(input.benchmarks),
        JSON.stringify(input.pricingTiers),
        JSON.stringify(input.longFormSections),
        JSON.stringify(input.faqs),
        input.primaryCompetitorSlug,
        input.schemaCategory,
        input.affiliateUrl || null,
        input.claimed ? 1 : 0,
        input.slug
      )
      .run();
  }

  const saved = await getReviewBySlugFromD1(input.slug);
  if (!saved) {
    throw new Error('Failed to load saved product');
  }
  return saved;
}

export async function deleteProductInD1(slug: string): Promise<void> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');
  await db.batch([
    db.prepare('DELETE FROM user_reviews WHERE product_slug = ?').bind(slug),
    db.prepare('DELETE FROM products WHERE slug = ?').bind(slug),
  ]);
}

export async function toggleProductFeaturedInD1(slug: string, featured: boolean): Promise<void> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');
  await db
    .prepare('UPDATE products SET featured = ? WHERE slug = ?')
    .bind(featured ? 1 : 0, slug)
    .run();
}

export async function updateProductAffiliateUrlInD1(
  slug: string,
  affiliateUrl: string | null
): Promise<void> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');
  await db
    .prepare('UPDATE products SET affiliate_url = ? WHERE slug = ?')
    .bind(affiliateUrl, slug)
    .run();
}

export async function updateProductClaimedInD1(
  slug: string,
  claimed: boolean
): Promise<void> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');
  await db
    .prepare('UPDATE products SET claimed = ? WHERE slug = ?')
    .bind(claimed ? 1 : 0, slug)
    .run();
}

export async function deleteUserReviewAndRecalcInD1(reviewId: string): Promise<void> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');

  const row = await db
    .prepare('SELECT id, product_slug, rating FROM user_reviews WHERE id = ? LIMIT 1')
    .bind(reviewId)
    .first<{ id: string; product_slug: string; rating: number }>();

  if (!row) return;

  const product = await db
    .prepare('SELECT user_rating, user_review_count FROM products WHERE slug = ? LIMIT 1')
    .bind(row.product_slug)
    .first<{ user_rating: number; user_review_count: number }>();

  const oldCount = Number(product?.user_review_count ?? 1);
  const oldAvg = Number(product?.user_rating ?? row.rating);
  const newCount = Math.max(0, oldCount - 1);
  const newAvg =
    newCount === 0
      ? 5.0
      : Number(Math.max(1, Math.min(5, (oldAvg * oldCount - row.rating) / newCount)).toFixed(2));

  await db.batch([
    db.prepare('DELETE FROM review_flags WHERE review_id = ?').bind(reviewId),
    db.prepare('DELETE FROM review_votes WHERE review_id = ?').bind(reviewId),
    db.prepare('DELETE FROM user_reviews WHERE id = ?').bind(reviewId),
    db
      .prepare('UPDATE products SET user_review_count = ?, user_rating = ? WHERE slug = ?')
      .bind(newCount, newAvg, row.product_slug),
  ]);
}

export async function getReviewerContextFromD1(params: {
  reviewerHash: string | null;
  ipHash: string;
}): Promise<{
  profile: ReviewerProfile | null;
  ownedReviewIds: string[];
  votedReviewIds: string[];
  flaggedReviewIds: string[];
}> {
  const db = await getD1Database();
  if (!db) {
    return { profile: null, ownedReviewIds: [], votedReviewIds: [], flaggedReviewIds: [] };
  }

  const voterHashes = params.reviewerHash && params.reviewerHash !== params.ipHash
    ? [params.reviewerHash, params.ipHash]
    : [params.ipHash];

  const votesQuery = voterHashes.length === 2
    ? db.prepare('SELECT DISTINCT review_id FROM review_votes WHERE voter_hash IN (?, ?)').bind(voterHashes[0], voterHashes[1])
    : db.prepare('SELECT DISTINCT review_id FROM review_votes WHERE voter_hash = ?').bind(voterHashes[0]);

  const flagsQuery = voterHashes.length === 2
    ? db.prepare('SELECT DISTINCT review_id FROM review_flags WHERE reporter_hash IN (?, ?)').bind(voterHashes[0], voterHashes[1])
    : db.prepare('SELECT DISTINCT review_id FROM review_flags WHERE reporter_hash = ?').bind(voterHashes[0]);

  const [votesRes, flagsRes, profileRow, ownedRes] = await Promise.all([
    votesQuery.all<{ review_id: string }>(),
    flagsQuery.all<{ review_id: string }>(),
    params.reviewerHash
      ? db
          .prepare('SELECT display_name, role_title FROM reviewer_profiles WHERE reviewer_hash = ? LIMIT 1')
          .bind(params.reviewerHash)
          .first<{ display_name: string | null; role_title: string | null }>()
      : Promise.resolve(null),
    params.reviewerHash
      ? db
          .prepare('SELECT id FROM user_reviews WHERE reviewer_hash = ?')
          .bind(params.reviewerHash)
          .all<{ id: string }>()
      : Promise.resolve({ results: [] as { id: string }[] }),
  ]);

  return {
    profile: profileRow?.display_name
      ? { displayName: profileRow.display_name, roleTitle: profileRow.role_title || '' }
      : null,
    ownedReviewIds: (ownedRes?.results || []).map((r) => r.id),
    votedReviewIds: (votesRes.results || []).map((r) => r.review_id),
    flaggedReviewIds: (flagsRes.results || []).map((r) => r.review_id),
  };
}

export async function getMyReviewsFromD1(reviewerHash: string): Promise<MyReviewItem[]> {
  const db = await getD1Database();
  if (!db || !reviewerHash) return [];

  const res = await db
    .prepare(
      `SELECT ur.*, p.name AS product_name, p.website_domain AS website_domain
       FROM user_reviews ur
       LEFT JOIN products p ON p.slug = ur.product_slug
       WHERE ur.reviewer_hash = ?
       ORDER BY ur.created_at DESC`
    )
    .bind(reviewerHash)
    .all<UserReviewRow & { product_name: string | null; website_domain: string | null }>();

  return (res.results || []).map((row) => ({
    ...mapUserReviewRow(row),
    productSlug: row.product_slug,
    productName: row.product_name || row.product_slug,
    websiteDomain: row.website_domain || '',
  }));
}

export async function upsertReviewerProfileInD1(params: {
  reviewerHash: string;
  displayName: string;
  roleTitle: string;
}): Promise<ReviewerProfile> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');

  await db
    .prepare(
      "INSERT INTO reviewer_profiles (reviewer_hash, display_name, role_title, updated_at) VALUES (?, ?, ?, datetime('now')) ON CONFLICT(reviewer_hash) DO UPDATE SET display_name = excluded.display_name, role_title = excluded.role_title, updated_at = datetime('now')"
    )
    .bind(params.reviewerHash, params.displayName, params.roleTitle)
    .run();

  return { displayName: params.displayName, roleTitle: params.roleTitle };
}

export async function updateOwnReviewInD1(params: {
  reviewId: string;
  reviewerHash: string;
  rating: number;
  title?: string;
  experienceDate?: string;
  pros?: string;
  cons?: string;
  recommended: boolean;
  comment: string;
}): Promise<{ review: UserReview; productSlug: string; productRating: number; productReviewCount: number }> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');

  const existing = await db
    .prepare('SELECT * FROM user_reviews WHERE id = ? LIMIT 1')
    .bind(params.reviewId)
    .first<UserReviewRow>();

  if (!existing) {
    throw new Error('Review not found');
  }
  if (!existing.reviewer_hash || existing.reviewer_hash !== params.reviewerHash) {
    throw new Error('Forbidden');
  }

  const product = await db
    .prepare('SELECT user_rating, user_review_count FROM products WHERE slug = ? LIMIT 1')
    .bind(existing.product_slug)
    .first<{ user_rating: number; user_review_count: number }>();

  const clampedRating = Math.round(Math.min(5, Math.max(1, Number(params.rating))) * 2) / 2;
  const oldCount = Number(product?.user_review_count ?? 1);
  const oldAvg = Number(product?.user_rating ?? existing.rating);
  const nextAvg =
    oldCount > 0
      ? Number(
          Math.max(
            1,
            Math.min(5, (oldAvg * oldCount - Number(existing.rating) + clampedRating) / oldCount)
          ).toFixed(2)
        )
      : clampedRating;

  const updatedDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  await db.batch([
    db
      .prepare(
        'UPDATE user_reviews SET rating = ?, title = ?, experience_date = ?, pros = ?, cons = ?, recommended = ?, comment = ?, updated_at = ? WHERE id = ? AND reviewer_hash = ?'
      )
      .bind(
        clampedRating,
        params.title || null,
        params.experienceDate || null,
        params.pros || null,
        params.cons || null,
        params.recommended ? 1 : 0,
        params.comment,
        updatedDate,
        params.reviewId,
        params.reviewerHash
      ),
    db
      .prepare('UPDATE products SET user_rating = ? WHERE slug = ?')
      .bind(nextAvg, existing.product_slug),
  ]);

  const saved = await db
    .prepare('SELECT * FROM user_reviews WHERE id = ? LIMIT 1')
    .bind(params.reviewId)
    .first<UserReviewRow>();

  return {
    review: mapUserReviewRow(saved || existing),
    productSlug: existing.product_slug,
    productRating: nextAvg,
    productReviewCount: oldCount,
  };
}

export async function deleteOwnReviewInD1(
  reviewId: string,
  reviewerHash: string
): Promise<{ productSlug: string; productRating: number; productReviewCount: number }> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');

  const existing = await db
    .prepare('SELECT id, product_slug, reviewer_hash FROM user_reviews WHERE id = ? LIMIT 1')
    .bind(reviewId)
    .first<{ id: string; product_slug: string; reviewer_hash: string | null }>();

  if (!existing) {
    throw new Error('Review not found');
  }
  if (!existing.reviewer_hash || existing.reviewer_hash !== reviewerHash) {
    throw new Error('Forbidden');
  }

  await deleteUserReviewAndRecalcInD1(reviewId);

  const product = await db
    .prepare('SELECT user_rating, user_review_count FROM products WHERE slug = ? LIMIT 1')
    .bind(existing.product_slug)
    .first<{ user_rating: number; user_review_count: number }>();

  return {
    productSlug: existing.product_slug,
    productRating: Number(product?.user_rating ?? 5),
    productReviewCount: Number(product?.user_review_count ?? 0),
  };
}
