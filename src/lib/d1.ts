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
  website_domain: string;
  updated_at: string;
  updated_iso: string;
  badge: string | null;
  featured: number;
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
  author: string;
  role: string;
  rating: number;
  date: string;
  verified: number;
  comment: string;
  helpful_count?: number;
  status?: string;
  created_at?: string;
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

export interface PlatformStats {
  productsCount: number;
  userReviewsCount: number;
  submissionsCount: number;
  subscribersCount: number;
  helpfulVotesCount: number;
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
    websiteDomain: row.website_domain,
    updatedAt: row.updated_at,
    updatedIso: row.updated_iso,
    badge: row.badge ?? undefined,
    featured: Boolean(row.featured),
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
    author: row.author,
    role: row.role,
    rating: Number(row.rating),
    date: row.date,
    verified: Boolean(row.verified),
    comment: row.comment,
    helpfulCount: Number(row.helpful_count ?? 0),
    status: row.status ?? 'published',
  };
}

export async function getAllReviewsFromD1(): Promise<ProductReview[]> {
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
}

export async function getReviewBySlugFromD1(slug: string): Promise<ProductReview | undefined> {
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

export async function searchReviewsFromD1(query: string): Promise<ProductReview[]> {
  const all = await getAllReviewsFromD1();
  const q = query.trim().toLowerCase();
  if (!q) return all;
  return all.filter(
    (r) =>
      r.name.toLowerCase().includes(q) ||
      r.subCategory.toLowerCase().includes(q) ||
      r.categoryLabel.toLowerCase().includes(q) ||
      r.summary.toLowerCase().includes(q) ||
      r.bestFor.toLowerCase().includes(q) ||
      r.pros.some((p) => p.toLowerCase().includes(q))
  );
}

export async function insertUserReviewInD1(input: {
  productSlug: string;
  author: string;
  role: string;
  rating: number;
  comment: string;
}): Promise<{ review: UserReview; persisted: boolean }> {
  const id = `rev-${crypto.randomUUID()}`;
  const formattedDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const clampedRating = Math.round(Math.min(5, Math.max(1, Number(input.rating))) * 2) / 2;

  const review: UserReview = {
    id,
    author: input.author,
    role: input.role || 'Verified User',
    rating: clampedRating,
    date: formattedDate,
    verified: true,
    comment: input.comment,
    helpfulCount: 0,
    status: 'published',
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

  await db.batch([
    db
      .prepare(
        "INSERT INTO user_reviews (id, product_slug, author, role, rating, date, verified, comment, helpful_count, status) VALUES (?, ?, ?, ?, ?, ?, 1, ?, 0, 'published')"
      )
      .bind(
        review.id,
        input.productSlug,
        review.author,
        review.role,
        review.rating,
        review.date,
        review.comment
      ),
    db
      .prepare('UPDATE products SET user_review_count = ?, user_rating = ? WHERE slug = ?')
      .bind(newCount, newAvg, input.productSlug),
  ]);

  return { review, persisted: true };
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
  voterHash: string
): Promise<{ helpfulCount: number; alreadyVoted: boolean }> {
  const db = await getD1Database();
  if (!db) {
    return { helpfulCount: 1, alreadyVoted: false };
  }

  const existingReview = await db
    .prepare('SELECT id, helpful_count FROM user_reviews WHERE id = ? LIMIT 1')
    .bind(reviewId)
    .first<{ id: string; helpful_count: number }>();

  if (!existingReview) {
    throw new Error('Review not found');
  }

  const existingVote = await db
    .prepare('SELECT id FROM review_votes WHERE review_id = ? AND voter_hash = ? LIMIT 1')
    .bind(reviewId, voterHash)
    .first<{ id: string }>();

  if (existingVote) {
    return {
      helpfulCount: Number(existingReview.helpful_count ?? 0),
      alreadyVoted: true,
    };
  }

  const nextCount = Number(existingReview.helpful_count ?? 0) + 1;
  await db.batch([
    db
      .prepare('INSERT INTO review_votes (id, review_id, voter_hash) VALUES (?, ?, ?)')
      .bind(`vote-${crypto.randomUUID()}`, reviewId, voterHash),
    db
      .prepare('UPDATE user_reviews SET helpful_count = ? WHERE id = ?')
      .bind(nextCount, reviewId),
  ]);

  return { helpfulCount: nextCount, alreadyVoted: false };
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
    };
  }

  try {
    const [p, ur, sub, subs, votes] = await db.batch([
      db.prepare('SELECT COUNT(*) as c FROM products'),
      db.prepare('SELECT COUNT(*) as c FROM user_reviews'),
      db.prepare('SELECT COUNT(*) as c FROM product_submissions'),
      db.prepare('SELECT COUNT(*) as c FROM subscribers'),
      db.prepare('SELECT COUNT(*) as c FROM review_votes'),
    ]);
    return {
      productsCount: Number((p.results?.[0] as { c: number } | undefined)?.c ?? 0),
      userReviewsCount: Number((ur.results?.[0] as { c: number } | undefined)?.c ?? 0),
      submissionsCount: Number((sub.results?.[0] as { c: number } | undefined)?.c ?? 0),
      subscribersCount: Number((subs.results?.[0] as { c: number } | undefined)?.c ?? 0),
      helpfulVotesCount: Number((votes.results?.[0] as { c: number } | undefined)?.c ?? 0),
    };
  } catch {
    return {
      productsCount: PRODUCT_REVIEWS.length,
      userReviewsCount: PRODUCT_REVIEWS.reduce((s, r) => s + r.userReviews.length, 0),
      submissionsCount: 0,
      subscribersCount: 0,
      helpfulVotesCount: 0,
    };
  }
}

export async function getAdminDashboardDataFromD1(): Promise<{
  stats: PlatformStats;
  recentReviews: (UserReview & { productSlug: string })[];
  submissions: SubmissionRow[];
  auditLogs: AuditLogRow[];
}> {
  const stats = await getPlatformStatsFromD1();
  const db = await getD1Database();
  if (!db) {
    return { stats, recentReviews: [], submissions: [], auditLogs: [] };
  }

  const [revRes, subRes, audRes] = await db.batch([
    db.prepare('SELECT * FROM user_reviews ORDER BY created_at DESC LIMIT 30'),
    db.prepare('SELECT * FROM product_submissions ORDER BY created_at DESC LIMIT 30'),
    db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 30'),
  ]);

  const recentReviews = ((revRes.results || []) as unknown as UserReviewRow[]).map((r) => ({
    ...mapUserReviewRow(r),
    productSlug: r.product_slug,
  }));

  return {
    stats,
    recentReviews,
    submissions: (subRes.results || []) as unknown as SubmissionRow[],
    auditLogs: (audRes.results || []) as unknown as AuditLogRow[],
  };
}
