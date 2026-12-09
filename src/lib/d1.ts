import { cache } from 'react';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import {
  CATEGORIES,
  PRODUCT_REVIEWS,
  normalizeCategorySlug,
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
  owner_user_id?: string | null;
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
  user_id?: string | null;
  updated_at?: string | null;
  created_at?: string;
}

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  roleTitle: string;
  role: 'user' | 'owner' | 'admin';
  status: 'active' | 'suspended';
  emailVerified?: boolean;
  createdAt: string;
}

export interface ProfileClaimItem {
  id: string;
  productSlug: string;
  productName: string;
  websiteDomain: string;
  userId: string;
  userName: string;
  userEmail: string;
  workEmail: string;
  companyRole: string;
  verificationMethod: 'dns' | 'editorial';
  verificationToken: string;
  notes: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedAt: string | null;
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
  testDuration?: string;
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

const DEFAULT_AUTHOR = {
  name: 'Verdicta Editorial Lab',
  role: 'Staff Analyst',
  avatarUrl: '',
  testDuration: '30-day benchmark',
};

function mapProductRow(row: ProductRow, reviews: UserReview[]): ProductReview {
  const canonicalCategory = normalizeCategorySlug(row.category);
  const canonicalLabel =
    CATEGORIES.find((c) => c.slug === canonicalCategory)?.name || row.category_label;
  return {
    slug: row.slug,
    name: row.name,
    subCategory: row.sub_category,
    category: canonicalCategory,
    categoryLabel: canonicalLabel,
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
    author: row.author_json ? safeJsonParse(row.author_json, DEFAULT_AUTHOR) : DEFAULT_AUTHOR,
    heroImageUrl: row.hero_image_url,
    heroImageAlt: row.hero_image_alt,
    pros: row.pros_json ? safeJsonParse<string[]>(row.pros_json, []) : [],
    cons: row.cons_json ? safeJsonParse<string[]>(row.cons_json, []) : [],
    benchmarks: row.benchmarks_json ? safeJsonParse<BenchmarkMetric[]>(row.benchmarks_json, []) : [],
    pricingTiers: row.pricing_tiers_json
      ? safeJsonParse<{ name: string; price: string; notes: string }[]>(row.pricing_tiers_json, [])
      : [],
    longFormSections: row.long_form_sections_json
      ? safeJsonParse<{ heading: string; body: string }[]>(row.long_form_sections_json, [])
      : [],
    faqs: row.faqs_json ? safeJsonParse<ReviewFAQ[]>(row.faqs_json, []) : [],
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

const SUMMARY_SELECT_COLUMNS = [
  'slug',
  'name',
  'sub_category',
  'category',
  'category_label',
  'tagline',
  'summary',
  'editorial_verdict',
  'editorial_score',
  'user_rating',
  'user_review_count',
  'starting_price',
  'starting_price_numeric',
  'has_free_tier',
  'is_open_source',
  'platforms',
  'best_for',
  'website_url',
  'affiliate_url',
  'website_domain',
  'updated_at',
  'updated_iso',
  'badge',
  'featured',
  'claimed',
  'read_time',
  'hero_image_url',
  'hero_image_alt',
  'primary_competitor_slug',
  'schema_category',
].join(', ');

export const getAllProductSummariesFromD1 = cache(async (): Promise<ProductReview[]> => {
  const db = await getD1Database();
  if (!db) return PRODUCT_REVIEWS;

  try {
    const productsRes = await db
      .prepare(`SELECT ${SUMMARY_SELECT_COLUMNS} FROM products ORDER BY featured DESC, editorial_score DESC`)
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

export const getRecentVerifiedUserReviewsFromD1 = cache(
  async (limit = 3): Promise<MyReviewItem[]> => {
    const db = await getD1Database();
    if (!db) {
      return PRODUCT_REVIEWS.flatMap((p) =>
        p.userReviews.slice(0, 1).map((ur) => ({
          ...ur,
          productSlug: p.slug,
          productName: p.name,
          websiteDomain: p.websiteDomain,
        }))
      ).slice(0, limit);
    }

    try {
      const res = await db
        .prepare(
          `SELECT ur.*, p.name AS product_name, p.website_domain AS website_domain
           FROM user_reviews ur
           JOIN products p ON p.slug = ur.product_slug
           WHERE ur.status = 'published'
           ORDER BY ur.created_at DESC, ur.helpful_count DESC
           LIMIT ?`
        )
        .bind(limit)
        .all<UserReviewRow & { product_name: string; website_domain: string }>();

      return (res.results || []).map((row) => ({
        ...mapUserReviewRow(row),
        productSlug: row.product_slug,
        productName: row.product_name || row.product_slug,
        websiteDomain: row.website_domain || '',
      }));
    } catch {
      return PRODUCT_REVIEWS.flatMap((p) =>
        p.userReviews.slice(0, 1).map((ur) => ({
          ...ur,
          productSlug: p.slug,
          productName: p.name,
          websiteDomain: p.websiteDomain,
        }))
      ).slice(0, limit);
    }
  }
);

export interface CatalogPickerItem {
  slug: string;
  name: string;
  subCategory: string;
  category: CategorySlug;
  categoryLabel: string;
  websiteDomain: string;
  editorialScore: number;
  userRating: number;
  userReviewCount: number;
  claimed?: boolean;
}

export interface SitemapProductItem {
  slug: string;
  websiteDomain: string;
  updatedIso: string;
}

function mapFallbackPickerItems(): CatalogPickerItem[] {
  return PRODUCT_REVIEWS.map((r) => ({
    slug: r.slug,
    name: r.name,
    subCategory: r.subCategory,
    category: r.category,
    categoryLabel: r.categoryLabel,
    websiteDomain: r.websiteDomain,
    editorialScore: r.editorialScore,
    userRating: r.userRating,
    userReviewCount: r.userReviewCount,
    claimed: r.claimed,
  }));
}

export const getCatalogPickerItemsFromD1 = cache(async (): Promise<CatalogPickerItem[]> => {
  const db = await getD1Database();
  if (!db) return mapFallbackPickerItems();

  try {
    const res = await db
      .prepare(
        'SELECT slug, name, sub_category, category, category_label, website_domain, editorial_score, user_rating, user_review_count, claimed FROM products ORDER BY featured DESC, editorial_score DESC'
      )
      .all<{
        slug: string;
        name: string;
        sub_category: string;
        category: CategorySlug;
        category_label: string;
        website_domain: string;
        editorial_score: number;
        user_rating: number;
        user_review_count: number;
        claimed: number;
      }>();
    const rows = res.results || [];
    if (rows.length === 0) return mapFallbackPickerItems();
    return rows.map((r) => ({
      slug: r.slug,
      name: r.name,
      subCategory: r.sub_category || '',
      category: r.category,
      categoryLabel: r.category_label || '',
      websiteDomain: r.website_domain,
      editorialScore: Number(r.editorial_score || 0),
      userRating: Number(r.user_rating || 0),
      userReviewCount: Number(r.user_review_count || 0),
      claimed: Boolean(r.claimed),
    }));
  } catch {
    return mapFallbackPickerItems();
  }
});

export const getSitemapItemsFromD1 = cache(async (): Promise<SitemapProductItem[]> => {
  const db = await getD1Database();
  if (!db) {
    return PRODUCT_REVIEWS.map((r) => ({
      slug: r.slug,
      websiteDomain: r.websiteDomain,
      updatedIso: r.updatedIso,
    }));
  }

  try {
    const res = await db
      .prepare(
        'SELECT slug, website_domain, updated_iso FROM products ORDER BY featured DESC, editorial_score DESC'
      )
      .all<{ slug: string; website_domain: string; updated_iso: string }>();
    const rows = res.results || [];
    if (rows.length === 0) {
      return PRODUCT_REVIEWS.map((r) => ({
        slug: r.slug,
        websiteDomain: r.websiteDomain,
        updatedIso: r.updatedIso,
      }));
    }
    return rows.map((r) => ({
      slug: r.slug,
      websiteDomain: r.website_domain,
      updatedIso: r.updated_iso || '2026-12-03',
    }));
  } catch {
    return PRODUCT_REVIEWS.map((r) => ({
      slug: r.slug,
      websiteDomain: r.websiteDomain,
      updatedIso: r.updatedIso,
    }));
  }
});

export const getCategoryStatsFromD1 = cache(
  async (): Promise<Record<string, { count: number; avgRating: number }>> => {
    const fallback = () => {
      const map: Record<string, { count: number; total: number }> = {};
      for (const p of PRODUCT_REVIEWS) {
        const prev = map[p.category] || { count: 0, total: 0 };
        map[p.category] = { count: prev.count + 1, total: prev.total + (p.userRating || 4.5) };
      }
      const out: Record<string, { count: number; avgRating: number }> = {};
      for (const [k, v] of Object.entries(map)) {
        out[k] = { count: v.count, avgRating: v.count > 0 ? v.total / v.count : 0 };
      }
      return out;
    };

    const db = await getD1Database();
    if (!db) return fallback();

    try {
      const res = await db
        .prepare(
          'SELECT category, COUNT(*) as cnt, COALESCE(AVG(CASE WHEN user_review_count > 0 THEN user_rating ELSE NULL END), 0) as avg_rating FROM products GROUP BY category'
        )
        .all<{ category: string; cnt: number; avg_rating: number }>();
      const rows = res.results || [];
      if (rows.length === 0) return fallback();
      const out: Record<string, { count: number; avgRating: number }> = {};
      for (const r of rows) {
        out[r.category] = {
          count: Number(r.cnt || 0),
          avgRating: Number(r.avg_rating || 0),
        };
      }
      return out;
    } catch {
      return fallback();
    }
  }
);

export const getSiteCountsFromD1 = cache(
  async (): Promise<{ productsCount: number; totalUserReviews: number }> => {
    const db = await getD1Database();
    if (!db) {
      return {
        productsCount: PRODUCT_REVIEWS.length,
        totalUserReviews: PRODUCT_REVIEWS.reduce((sum, p) => sum + p.userReviewCount, 0),
      };
    }

    try {
      const row = await db
        .prepare(
          'SELECT COUNT(*) as productsCount, COALESCE(SUM(user_review_count), 0) as totalUserReviews FROM products'
        )
        .first<{ productsCount: number; totalUserReviews: number }>();
      if (!row || Number(row.productsCount || 0) === 0) {
        return {
          productsCount: PRODUCT_REVIEWS.length,
          totalUserReviews: PRODUCT_REVIEWS.reduce((sum, p) => sum + p.userReviewCount, 0),
        };
      }
      return {
        productsCount: Number(row.productsCount || 0),
        totalUserReviews: Number(row.totalUserReviews || 0),
      };
    } catch {
      return {
        productsCount: PRODUCT_REVIEWS.length,
        totalUserReviews: PRODUCT_REVIEWS.reduce((sum, p) => sum + p.userReviewCount, 0),
      };
    }
  }
);

export const getCategoryProductsFromD1 = cache(
  async (category: CategorySlug): Promise<ProductReview[]> => {
    const db = await getD1Database();
    if (!db) return PRODUCT_REVIEWS.filter((r) => r.category === category);

    try {
      const productsRes = await db
        .prepare(
          `SELECT ${SUMMARY_SELECT_COLUMNS} FROM products WHERE category = ? ORDER BY editorial_score DESC`
        )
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
          `SELECT ${SUMMARY_SELECT_COLUMNS} FROM products WHERE category = ? AND slug != ? ORDER BY editorial_score DESC LIMIT ?`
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
  const q = query.trim().toLowerCase();
  if (!q) {
    return getAllProductSummariesFromD1();
  }

  const db = await getD1Database();
  if (db) {
    try {
      const like = `%${q.replace(/[%_]/g, '')}%`;
      const res = await db
        .prepare(
          `SELECT ${SUMMARY_SELECT_COLUMNS} FROM products
           WHERE LOWER(name) LIKE ?
              OR LOWER(website_domain) LIKE ?
              OR LOWER(sub_category) LIKE ?
              OR LOWER(category_label) LIKE ?
              OR LOWER(summary) LIKE ?
              OR LOWER(best_for) LIKE ?
           ORDER BY featured DESC, editorial_score DESC
           LIMIT 48`
        )
        .bind(like, like, like, like, like, like)
        .all<ProductRow>();
      return (res.results || []).map((row) => mapProductRow(row, []));
    } catch {
      // Fallback to in-memory summary filter
    }
  }

  const all = await getAllProductSummariesFromD1();
  return all.filter(
    (r) =>
      r.name.toLowerCase().includes(q) ||
      r.slug.toLowerCase().includes(q) ||
      r.websiteDomain.toLowerCase().includes(q) ||
      r.tagline.toLowerCase().includes(q) ||
      r.subCategory.toLowerCase().includes(q) ||
      r.categoryLabel.toLowerCase().includes(q) ||
      r.summary.toLowerCase().includes(q) ||
      r.bestFor.toLowerCase().includes(q)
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
  recommended?: boolean | null;
  verified?: boolean;
  reviewerHash?: string;
  userId?: string;
  comment: string;
}): Promise<{ review: UserReview; persisted: boolean }> {
  const id = `rev-${crypto.randomUUID()}`;
  const formattedDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const clampedRating = Math.round(Math.min(5, Math.max(1, Number(input.rating))) * 2) / 2;
  const recommendedFlag: boolean | undefined =
    input.recommended === true ? true : input.recommended === false ? false : undefined;
  const verifiedFlag = Boolean(input.verified);

  const review: UserReview = {
    id,
    title: input.title?.trim() || undefined,
    author: input.author,
    role: input.role || 'Community Member',
    rating: clampedRating,
    date: formattedDate,
    experienceDate: input.experienceDate?.trim() || undefined,
    verified: verifiedFlag,
    comment: input.comment,
    pros: input.pros?.trim() || undefined,
    cons: input.cons?.trim() || undefined,
    ...(recommendedFlag !== undefined ? { recommended: recommendedFlag } : {}),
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
        "INSERT INTO user_reviews (id, product_slug, title, author, role, rating, date, experience_date, verified, comment, pros, cons, recommended, reviewer_hash, user_id, helpful_count, status, flags_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'published', 0)"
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
        verifiedFlag ? 1 : 0,
        review.comment,
        review.pros || null,
        review.cons || null,
        recommendedFlag === undefined ? null : recommendedFlag ? 1 : 0,
        input.reviewerHash || null,
        input.userId || null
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
  users: PublicUser[];
  profileClaims: ProfileClaimItem[];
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
      users: [],
      profileClaims: [],
    };
  }

  await ensureEmailVerificationColumns(db);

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
    usersRes,
    claimsRes,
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
    db.prepare('SELECT id, email, name, role_title, role, status, email_verified, created_at FROM users ORDER BY created_at DESC LIMIT 100'),
    db.prepare(
      `SELECT pc.*, p.name AS product_name, p.website_domain AS website_domain, u.name AS user_name, u.email AS user_email
       FROM profile_claims pc
       LEFT JOIN products p ON p.slug = pc.product_slug
       LEFT JOIN users u ON u.id = pc.user_id
       ORDER BY CASE WHEN pc.status = 'pending' THEN 0 ELSE 1 END, pc.created_at DESC
       LIMIT 100`
    ),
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
  const users = ((usersRes.results || []) as unknown as Array<{
    id: string;
    email: string;
    name: string;
    role_title: string | null;
    role: string;
    status: string;
    email_verified?: number | null;
    created_at: string;
  }>).map((u) => ({
    id: u.id,
    email: u.email,
    name: u.name,
    roleTitle: u.role_title || '',
    role: (u.role === 'admin' || u.role === 'owner' ? u.role : 'user') as PublicUser['role'],
    status: (u.status === 'suspended' ? 'suspended' : 'active') as PublicUser['status'],
    emailVerified: Number(u.email_verified ?? 1) === 1,
    createdAt: u.created_at,
  }));
  const profileClaims = ((claimsRes.results || []) as unknown as Array<{
    id: string;
    product_slug: string;
    product_name: string | null;
    website_domain: string | null;
    user_id: string;
    user_name: string | null;
    user_email: string | null;
    work_email: string;
    company_role: string;
    verification_method: string;
    verification_token: string;
    notes: string | null;
    status: string;
    created_at: string;
    reviewed_at: string | null;
  }>).map((c) => ({
    id: c.id,
    productSlug: c.product_slug,
    productName: c.product_name || c.product_slug,
    websiteDomain: c.website_domain || '',
    userId: c.user_id,
    userName: c.user_name || 'User',
    userEmail: c.user_email || c.work_email,
    workEmail: c.work_email,
    companyRole: c.company_role,
    verificationMethod: (c.verification_method === 'editorial' ? 'editorial' : 'dns') as 'dns' | 'editorial',
    verificationToken: c.verification_token,
    notes: c.notes || '',
    status: (c.status === 'approved' || c.status === 'rejected' ? c.status : 'pending') as ProfileClaimItem['status'],
    createdAt: c.created_at,
    reviewedAt: c.reviewed_at || null,
  }));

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
    users,
    profileClaims,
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
    testDuration: input.testDuration || 'Editorial Verification · Rubric v5.0',
  };

  if (mode === 'create') {
    const cleanDomain = websiteDomain.toLowerCase().replace(/^www\./, '');
    const existing = await db
      .prepare(
        "SELECT slug, name FROM products WHERE slug = ? OR LOWER(REPLACE(website_domain, 'www.', '')) = ? LIMIT 1"
      )
      .bind(input.slug, cleanDomain)
      .first<{ slug: string; name: string }>();
    if (existing) {
      throw new Error(`Profile "${existing.name}" (${existing.slug}) already exists.`);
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
        0,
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
  userId?: string | null;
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

  const voterHashes = Array.from(
    new Set([params.reviewerHash, params.userId, params.ipHash].filter((v): v is string => Boolean(v)))
  );
  const placeholders = voterHashes.map(() => '?').join(', ');

  const ownedQuery =
    params.userId && params.reviewerHash
      ? db
          .prepare('SELECT id FROM user_reviews WHERE user_id = ? OR reviewer_hash = ?')
          .bind(params.userId, params.reviewerHash)
          .all<{ id: string }>()
      : params.userId
      ? db
          .prepare('SELECT id FROM user_reviews WHERE user_id = ?')
          .bind(params.userId)
          .all<{ id: string }>()
      : params.reviewerHash
      ? db
          .prepare('SELECT id FROM user_reviews WHERE reviewer_hash = ?')
          .bind(params.reviewerHash)
          .all<{ id: string }>()
      : Promise.resolve({ results: [] as { id: string }[] });

  const [votesRes, flagsRes, profileRow, ownedRes] = await Promise.all([
    db
      .prepare(`SELECT DISTINCT review_id FROM review_votes WHERE voter_hash IN (${placeholders})`)
      .bind(...voterHashes)
      .all<{ review_id: string }>(),
    db
      .prepare(`SELECT DISTINCT review_id FROM review_flags WHERE reporter_hash IN (${placeholders})`)
      .bind(...voterHashes)
      .all<{ review_id: string }>(),
    params.reviewerHash
      ? db
          .prepare('SELECT display_name, role_title FROM reviewer_profiles WHERE reviewer_hash = ? LIMIT 1')
          .bind(params.reviewerHash)
          .first<{ display_name: string | null; role_title: string | null }>()
      : Promise.resolve(null),
    ownedQuery,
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

export async function getMyReviewsFromD1(params: {
  reviewerHash?: string | null;
  userId?: string | null;
}): Promise<MyReviewItem[]> {
  const db = await getD1Database();
  if (!db || (!params.reviewerHash && !params.userId)) return [];

  const whereClause =
    params.userId && params.reviewerHash
      ? '(ur.user_id = ? OR ur.reviewer_hash = ?)'
      : params.userId
      ? 'ur.user_id = ?'
      : 'ur.reviewer_hash = ?';
  const bindings =
    params.userId && params.reviewerHash
      ? [params.userId, params.reviewerHash]
      : [params.userId || params.reviewerHash!];

  const res = await db
    .prepare(
      `SELECT ur.*, p.name AS product_name, p.website_domain AS website_domain
       FROM user_reviews ur
       LEFT JOIN products p ON p.slug = ur.product_slug
       WHERE ${whereClause}
       ORDER BY ur.created_at DESC`
    )
    .bind(...bindings)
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

function isReviewOwnerRow(
  existing: { reviewer_hash?: string | null; user_id?: string | null },
  ownership: { reviewerHash?: string | null; userId?: string | null }
): boolean {
  if (ownership.userId && existing.user_id && existing.user_id === ownership.userId) return true;
  if (ownership.reviewerHash && existing.reviewer_hash && existing.reviewer_hash === ownership.reviewerHash) {
    return true;
  }
  return false;
}

export async function updateOwnReviewInD1(params: {
  reviewId: string;
  reviewerHash?: string | null;
  userId?: string | null;
  rating: number;
  title?: string;
  experienceDate?: string;
  pros?: string;
  cons?: string;
  recommended: boolean | null;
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
  if (!isReviewOwnerRow(existing, params)) {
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
        'UPDATE user_reviews SET rating = ?, title = ?, experience_date = ?, pros = ?, cons = ?, recommended = ?, comment = ?, updated_at = ? WHERE id = ?'
      )
      .bind(
        clampedRating,
        params.title || null,
        params.experienceDate || null,
        params.pros || null,
        params.cons || null,
        params.recommended === null ? null : params.recommended ? 1 : 0,
        params.comment,
        updatedDate,
        params.reviewId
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
  ownership: { reviewerHash?: string | null; userId?: string | null }
): Promise<{ productSlug: string; productRating: number; productReviewCount: number }> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');

  const existing = await db
    .prepare('SELECT id, product_slug, reviewer_hash, user_id FROM user_reviews WHERE id = ? LIMIT 1')
    .bind(reviewId)
    .first<{ id: string; product_slug: string; reviewer_hash: string | null; user_id: string | null }>();

  if (!existing) {
    throw new Error('Review not found');
  }
  if (!isReviewOwnerRow(existing, ownership)) {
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

// ============================================================================
// RBAC USERS & PROFILE CLAIMS
// ============================================================================

let emailVerificationColsEnsured = false;

async function ensureEmailVerificationColumns(db: D1Database): Promise<void> {
  if (emailVerificationColsEnsured) return;
  try {
    await db.prepare('SELECT email_verified FROM users LIMIT 1').first();
    emailVerificationColsEnsured = true;
    return;
  } catch {
    // Column missing in older remote schema; add idempotently once
  }
  const alters = [
    'ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 1',
    'ALTER TABLE users ADD COLUMN email_verification_token_hash TEXT',
    'ALTER TABLE users ADD COLUMN email_verification_expires_at TEXT',
    'CREATE INDEX IF NOT EXISTS idx_users_verify_token ON users(email_verification_token_hash)',
  ];
  for (const sql of alters) {
    try {
      await db.prepare(sql).run();
    } catch {
      // Ignore if already exists
    }
  }
  emailVerificationColsEnsured = true;
}

export async function createUserInD1(params: {
  email: string;
  name: string;
  roleTitle: string;
  role: 'user' | 'owner';
  passwordHash: string;
  verificationTokenHash?: string;
  verificationExpiresAt?: string;
}): Promise<PublicUser> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');

  await ensureEmailVerificationColumns(db);

  const normalizedEmail = params.email.trim().toLowerCase();
  const existing = await db
    .prepare('SELECT id FROM users WHERE email = ? LIMIT 1')
    .bind(normalizedEmail)
    .first<{ id: string }>();
  if (existing) {
    throw new Error('An account with this email already exists.');
  }

  const id = `usr-${crypto.randomUUID()}`;
  const isVerifiedInt = params.verificationTokenHash ? 0 : 1;
  await db
    .prepare(
      "INSERT INTO users (id, email, name, role_title, role, password_hash, status, email_verified, email_verification_token_hash, email_verification_expires_at) VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)"
    )
    .bind(
      id,
      normalizedEmail,
      params.name,
      params.roleTitle || '',
      params.role,
      params.passwordHash,
      isVerifiedInt,
      params.verificationTokenHash || null,
      params.verificationExpiresAt || null
    )
    .run();

  const row = await db
    .prepare('SELECT id, email, name, role_title, role, status, email_verified, created_at FROM users WHERE id = ? LIMIT 1')
    .bind(id)
    .first<{
      id: string;
      email: string;
      name: string;
      role_title: string | null;
      role: 'user' | 'owner' | 'admin';
      status: 'active' | 'suspended';
      email_verified: number | null;
      created_at: string;
    }>();

  return {
    id,
    email: normalizedEmail,
    name: params.name,
    roleTitle: params.roleTitle || '',
    role: row?.role || params.role,
    status: row?.status || 'active',
    emailVerified: row ? Number(row.email_verified ?? 1) === 1 : isVerifiedInt === 1,
    createdAt: row?.created_at || new Date().toISOString(),
  };
}

export async function getUserByEmailWithPasswordInD1(email: string): Promise<{
  user: PublicUser;
  passwordHash: string;
} | null> {
  const db = await getD1Database();
  if (!db) return null;

  const row = await db
    .prepare('SELECT * FROM users WHERE email = ? LIMIT 1')
    .bind(email.trim().toLowerCase())
    .first<{
      id: string;
      email: string;
      name: string;
      role_title: string | null;
      role: string;
      password_hash: string;
      status: string;
      email_verified?: number | null;
      created_at: string;
    }>();

  if (!row) return null;

  return {
    user: {
      id: row.id,
      email: row.email,
      name: row.name,
      roleTitle: row.role_title || '',
      role: (row.role === 'admin' || row.role === 'owner' ? row.role : 'user') as PublicUser['role'],
      status: (row.status === 'suspended' ? 'suspended' : 'active') as PublicUser['status'],
      emailVerified: Number(row.email_verified ?? 1) === 1,
      createdAt: row.created_at,
    },
    passwordHash: row.password_hash,
  };
}

export async function getUserByIdInD1(userId: string): Promise<PublicUser | null> {
  const db = await getD1Database();
  if (!db || !userId) return null;

  const row = await db
    .prepare('SELECT * FROM users WHERE id = ? LIMIT 1')
    .bind(userId)
    .first<{
      id: string;
      email: string;
      name: string;
      role_title: string | null;
      role: string;
      status: string;
      email_verified?: number | null;
      created_at: string;
    }>();

  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    roleTitle: row.role_title || '',
    role: (row.role === 'admin' || row.role === 'owner' ? row.role : 'user') as PublicUser['role'],
    status: (row.status === 'suspended' ? 'suspended' : 'active') as PublicUser['status'],
    emailVerified: Number(row.email_verified ?? 1) === 1,
    createdAt: row.created_at,
  };
}

export async function setUserEmailVerificationTokenInD1(params: {
  userId: string;
  tokenHash: string;
  expiresAt: string;
}): Promise<void> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');
  await ensureEmailVerificationColumns(db);
  await db
    .prepare(
      'UPDATE users SET email_verification_token_hash = ?, email_verification_expires_at = ? WHERE id = ?'
    )
    .bind(params.tokenHash, params.expiresAt, params.userId)
    .run();
}

export async function verifyUserEmailByTokenHashInD1(tokenHash: string): Promise<PublicUser | null> {
  const db = await getD1Database();
  if (!db || !tokenHash) return null;
  await ensureEmailVerificationColumns(db);

  const row = await db
    .prepare(
      'SELECT id, email_verification_expires_at FROM users WHERE email_verification_token_hash = ? LIMIT 1'
    )
    .bind(tokenHash)
    .first<{ id: string; email_verification_expires_at: string | null }>();

  if (!row) return null;
  if (
    row.email_verification_expires_at &&
    Date.parse(row.email_verification_expires_at) < Date.now()
  ) {
    return null;
  }

  await db
    .prepare(
      'UPDATE users SET email_verified = 1, email_verification_token_hash = NULL, email_verification_expires_at = NULL WHERE id = ?'
    )
    .bind(row.id)
    .run();

  return getUserByIdInD1(row.id);
}

export async function updateUserProfileInD1(params: {
  userId: string;
  name: string;
  roleTitle: string;
}): Promise<PublicUser | null> {
  const db = await getD1Database();
  if (!db) return null;
  await db
    .prepare('UPDATE users SET name = ?, role_title = ? WHERE id = ?')
    .bind(params.name, params.roleTitle, params.userId)
    .run();
  return getUserByIdInD1(params.userId);
}

export async function updateUserRoleOrStatusInD1(params: {
  userId: string;
  role?: 'user' | 'owner' | 'admin';
  status?: 'active' | 'suspended';
}): Promise<void> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');

  if (params.role && params.status) {
    await db
      .prepare('UPDATE users SET role = ?, status = ? WHERE id = ?')
      .bind(params.role, params.status, params.userId)
      .run();
  } else if (params.role) {
    await db.prepare('UPDATE users SET role = ? WHERE id = ?').bind(params.role, params.userId).run();
  } else if (params.status) {
    await db
      .prepare('UPDATE users SET status = ? WHERE id = ?')
      .bind(params.status, params.userId)
      .run();
  }
}

export async function linkBrowserReviewsToUserInD1(
  userId: string,
  reviewerHash: string | null
): Promise<void> {
  if (!userId || !reviewerHash) return;
  const db = await getD1Database();
  if (!db) return;
  await db
    .prepare('UPDATE user_reviews SET user_id = ? WHERE reviewer_hash = ? AND user_id IS NULL')
    .bind(userId, reviewerHash)
    .run();
}

export async function getClaimedSlugsForUserInD1(userId: string): Promise<string[]> {
  if (!userId) return [];
  const db = await getD1Database();
  if (!db) return [];
  const res = await db
    .prepare('SELECT slug FROM products WHERE claimed = 1 AND owner_user_id = ?')
    .bind(userId)
    .all<{ slug: string }>();
  return (res.results || []).map((r) => r.slug);
}

export async function createProfileClaimInD1(params: {
  productSlug: string;
  userId: string;
  workEmail: string;
  companyRole: string;
  verificationMethod: 'dns' | 'editorial';
  notes?: string;
}): Promise<ProfileClaimItem> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');

  const product = await db
    .prepare('SELECT slug, name, website_domain, claimed, owner_user_id FROM products WHERE slug = ? LIMIT 1')
    .bind(params.productSlug)
    .first<{
      slug: string;
      name: string;
      website_domain: string;
      claimed: number;
      owner_user_id: string | null;
    }>();

  if (!product) {
    throw new Error('Selected profile does not exist.');
  }
  if (product.claimed && product.owner_user_id && product.owner_user_id !== params.userId) {
    throw new Error(`${product.name} has already been claimed by a verified representative.`);
  }

  const existingPending = await db
    .prepare("SELECT * FROM profile_claims WHERE product_slug = ? AND user_id = ? AND status = 'pending' LIMIT 1")
    .bind(params.productSlug, params.userId)
    .first<{
      id: string;
      verification_token: string;
      created_at: string;
    }>();

  const tokenBytes = crypto.getRandomValues(new Uint8Array(8));
  const tokenHex = Array.from(tokenBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const id = existingPending?.id || `clm-${crypto.randomUUID()}`;
  const verificationToken = existingPending?.verification_token || `verdicta-verify=${tokenHex}`;

  if (existingPending) {
    await db
      .prepare(
        'UPDATE profile_claims SET work_email = ?, company_role = ?, verification_method = ?, notes = ? WHERE id = ?'
      )
      .bind(
        params.workEmail,
        params.companyRole,
        params.verificationMethod,
        params.notes || null,
        id
      )
      .run();
  } else {
    await db
      .prepare(
        "INSERT INTO profile_claims (id, product_slug, user_id, work_email, company_role, verification_method, verification_token, notes, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')"
      )
      .bind(
        id,
        params.productSlug,
        params.userId,
        params.workEmail,
        params.companyRole,
        params.verificationMethod,
        verificationToken,
        params.notes || null
      )
      .run();
  }

  const user = await getUserByIdInD1(params.userId);
  return {
    id,
    productSlug: product.slug,
    productName: product.name,
    websiteDomain: product.website_domain,
    userId: params.userId,
    userName: user?.name || 'User',
    userEmail: user?.email || params.workEmail,
    workEmail: params.workEmail,
    companyRole: params.companyRole,
    verificationMethod: params.verificationMethod,
    verificationToken,
    notes: params.notes || '',
    status: 'pending',
    createdAt: existingPending?.created_at || new Date().toISOString(),
    reviewedAt: null,
  };
}

export async function getClaimsForUserInD1(userId: string): Promise<ProfileClaimItem[]> {
  if (!userId) return [];
  const db = await getD1Database();
  if (!db) return [];

  const res = await db
    .prepare(
      `SELECT pc.*, p.name AS product_name, p.website_domain AS website_domain, u.name AS user_name, u.email AS user_email
       FROM profile_claims pc
       LEFT JOIN products p ON p.slug = pc.product_slug
       LEFT JOIN users u ON u.id = pc.user_id
       WHERE pc.user_id = ?
       ORDER BY pc.created_at DESC`
    )
    .bind(userId)
    .all<{
      id: string;
      product_slug: string;
      product_name: string | null;
      website_domain: string | null;
      user_id: string;
      user_name: string | null;
      user_email: string | null;
      work_email: string;
      company_role: string;
      verification_method: string;
      verification_token: string;
      notes: string | null;
      status: string;
      created_at: string;
      reviewed_at: string | null;
    }>();

  return (res.results || []).map((c) => ({
    id: c.id,
    productSlug: c.product_slug,
    productName: c.product_name || c.product_slug,
    websiteDomain: c.website_domain || '',
    userId: c.user_id,
    userName: c.user_name || 'User',
    userEmail: c.user_email || c.work_email,
    workEmail: c.work_email,
    companyRole: c.company_role,
    verificationMethod: (c.verification_method === 'editorial' ? 'editorial' : 'dns') as 'dns' | 'editorial',
    verificationToken: c.verification_token,
    notes: c.notes || '',
    status: (c.status === 'approved' || c.status === 'rejected' ? c.status : 'pending') as ProfileClaimItem['status'],
    createdAt: c.created_at,
    reviewedAt: c.reviewed_at || null,
  }));
}

export async function approveClaimInD1(claimId: string): Promise<void> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');

  const claim = await db
    .prepare('SELECT id, product_slug, user_id FROM profile_claims WHERE id = ? LIMIT 1')
    .bind(claimId)
    .first<{ id: string; product_slug: string; user_id: string }>();
  if (!claim) throw new Error('Claim not found');

  const user = await db
    .prepare('SELECT role FROM users WHERE id = ? LIMIT 1')
    .bind(claim.user_id)
    .first<{ role: string }>();

  const statements = [
    db
      .prepare("UPDATE profile_claims SET status = 'approved', reviewed_at = datetime('now') WHERE id = ?")
      .bind(claimId),
    db
      .prepare("UPDATE profile_claims SET status = 'rejected', reviewed_at = datetime('now') WHERE product_slug = ? AND id != ? AND status = 'pending'")
      .bind(claim.product_slug, claimId),
    db
      .prepare('UPDATE products SET claimed = 1, owner_user_id = ? WHERE slug = ?')
      .bind(claim.user_id, claim.product_slug),
  ];

  if (user && user.role === 'user') {
    statements.push(db.prepare("UPDATE users SET role = 'owner' WHERE id = ?").bind(claim.user_id));
  }

  await db.batch(statements);
}

export async function rejectClaimInD1(claimId: string): Promise<void> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');
  await db
    .prepare("UPDATE profile_claims SET status = 'rejected', reviewed_at = datetime('now') WHERE id = ?")
    .bind(claimId)
    .run();
}

export async function verifyClaimByDnsInD1(params: {
  claimId: string;
  userId: string;
}): Promise<{ verified: boolean; domain: string; token: string; message: string }> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');

  const row = await db
    .prepare(
      `SELECT pc.id, pc.user_id, pc.product_slug, pc.verification_token, pc.status, p.website_domain
       FROM profile_claims pc
       JOIN products p ON p.slug = pc.product_slug
       WHERE pc.id = ? LIMIT 1`
    )
    .bind(params.claimId)
    .first<{
      id: string;
      user_id: string;
      product_slug: string;
      verification_token: string;
      status: string;
      website_domain: string;
    }>();

  if (!row) throw new Error('Claim not found');
  if (row.user_id !== params.userId) throw new Error('Forbidden');

  if (row.status === 'approved') {
    return {
      verified: true,
      domain: row.website_domain,
      token: row.verification_token,
      message: `${row.website_domain} is already verified and claimed.`,
    };
  }

  const dohUrl = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(row.website_domain)}&type=TXT`;
  const res = await fetch(dohUrl, {
    headers: { Accept: 'application/dns-json' },
    signal: AbortSignal.timeout(7000),
  });

  if (!res.ok) {
    return {
      verified: false,
      domain: row.website_domain,
      token: row.verification_token,
      message: 'DNS lookup service temporarily unavailable. Try again in a moment.',
    };
  }

  const dnsJson = (await res.json()) as { Answer?: Array<{ type: number; data: string }> };
  const txtValues = (dnsJson.Answer || [])
    .filter((a) => a.type === 16)
    .map((a) => a.data.replace(/^"|"$/g, ''));

  const matched = txtValues.some((txt) => txt.includes(row.verification_token));
  if (!matched) {
    return {
      verified: false,
      domain: row.website_domain,
      token: row.verification_token,
      message: `TXT record "${row.verification_token}" was not found on ${row.website_domain} yet. DNS changes can take a few minutes to propagate.`,
    };
  }

  await approveClaimInD1(row.id);
  return {
    verified: true,
    domain: row.website_domain,
    token: row.verification_token,
    message: `DNS TXT verified! You are now the official owner of ${row.website_domain}.`,
  };
}

export async function ownerReplyToReviewInD1(params: {
  reviewId: string;
  actorUserId: string;
  actorRole: 'user' | 'owner' | 'admin';
  replyText: string | null;
  replyAuthor?: string | null;
}): Promise<{ productSlug: string; review: UserReview }> {
  const db = await getD1Database();
  if (!db) throw new Error('Cloudflare D1 binding unavailable');

  const row = await db
    .prepare(
      `SELECT ur.id, ur.product_slug, p.name AS product_name, p.claimed, p.owner_user_id
       FROM user_reviews ur
       JOIN products p ON p.slug = ur.product_slug
       WHERE ur.id = ? LIMIT 1`
    )
    .bind(params.reviewId)
    .first<{
      id: string;
      product_slug: string;
      product_name: string;
      claimed: number;
      owner_user_id: string | null;
    }>();

  if (!row) throw new Error('Review not found');

  const isAdmin = params.actorRole === 'admin';
  const isOwner = Boolean(row.claimed && row.owner_user_id && row.owner_user_id === params.actorUserId);
  if (!isAdmin && !isOwner) {
    throw new Error('Only verified owners of this claimed profile or admins can reply.');
  }

  await replyToReviewInD1(
    params.reviewId,
    params.replyText,
    params.replyAuthor || `${row.product_name} Team`
  );

  const updated = await db
    .prepare('SELECT * FROM user_reviews WHERE id = ? LIMIT 1')
    .bind(params.reviewId)
    .first<UserReviewRow>();

  return {
    productSlug: row.product_slug,
    review: mapUserReviewRow(updated!),
  };
}

export async function cleanupDuplicateProfilesInD1(): Promise<{
  removedCount: number;
  removedSlugs: string[];
}> {
  const db = await getD1Database();
  if (!db) return { removedCount: 0, removedSlugs: [] };

  const res = await db
    .prepare(
      'SELECT rowid, slug, name, website_domain, user_review_count, claimed FROM products ORDER BY user_review_count DESC, claimed DESC, length(slug) ASC, rowid ASC'
    )
    .all<{
      rowid: number;
      slug: string;
      name: string;
      website_domain: string;
      user_review_count: number;
      claimed: number;
    }>();

  const rows = res.results || [];
  const keptByDomain = new Map<string, string>();
  const keptByName = new Map<string, string>();
  const toDelete: Array<{ dupSlug: string; keepSlug: string }> = [];

  for (const r of rows) {
    const dom = (r.website_domain || '')
      .trim()
      .toLowerCase()
      .replace(/^(www|app|m|mobile|web|portal|go|my)\./, '')
      .replace(/\.$/, '');
    const nameKey = (r.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');

    const matchByDom = dom ? keptByDomain.get(dom) : undefined;
    const matchByName = nameKey.length >= 4 ? keptByName.get(nameKey) : undefined;
    const keepSlug = matchByDom || matchByName;

    if (keepSlug && keepSlug !== r.slug) {
      toDelete.push({ dupSlug: r.slug, keepSlug });
    } else {
      if (dom && !keptByDomain.has(dom)) keptByDomain.set(dom, r.slug);
      if (nameKey.length >= 4 && !keptByName.has(nameKey)) keptByName.set(nameKey, r.slug);
    }
  }

  if (toDelete.length === 0) {
    return { removedCount: 0, removedSlugs: [] };
  }

  const stmts: D1PreparedStatement[] = [];
  for (const { dupSlug, keepSlug } of toDelete) {
    stmts.push(
      db.prepare('UPDATE user_reviews SET product_slug = ? WHERE product_slug = ?').bind(keepSlug, dupSlug),
      db.prepare('UPDATE profile_claims SET product_slug = ? WHERE product_slug = ?').bind(keepSlug, dupSlug),
      db.prepare('DELETE FROM products WHERE slug = ?').bind(dupSlug)
    );
  }
  await db.batch(stmts);

  return {
    removedCount: toDelete.length,
    removedSlugs: toDelete.map((d) => d.dupSlug),
  };
}

let engagementSchemaReady = false;

export async function ensureEngagementTablesInD1(db: D1Database | null): Promise<void> {
  if (!db || engagementSchemaReady) return;
  try {
    await db.batch([
      db.prepare(`CREATE TABLE IF NOT EXISTS user_bookmarks (
        user_id TEXT NOT NULL,
        product_slug TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (user_id, product_slug)
      )`),
      db.prepare(`CREATE TABLE IF NOT EXISTS user_interests (
        user_id TEXT PRIMARY KEY,
        categories_json TEXT NOT NULL DEFAULT '{}',
        recent_slugs_json TEXT NOT NULL DEFAULT '[]',
        recent_queries_json TEXT NOT NULL DEFAULT '[]',
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`),
      db.prepare(`CREATE TABLE IF NOT EXISTS profile_engagement (
        product_slug TEXT PRIMARY KEY,
        views_7d INTEGER NOT NULL DEFAULT 0,
        views_total INTEGER NOT NULL DEFAULT 0,
        compare_count INTEGER NOT NULL DEFAULT 0,
        bookmark_count INTEGER NOT NULL DEFAULT 0,
        last_engaged_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`),
    ]);
    engagementSchemaReady = true;
  } catch {
    // non-fatal fallback
  }
}

export async function getTrendingProfileScoresFromD1(): Promise<Record<string, number>> {
  const db = await getD1Database();
  if (!db) return {};
  try {
    const res = await db
      .prepare(
        'SELECT product_slug, views_7d, bookmark_count FROM profile_engagement ORDER BY (views_7d + bookmark_count * 4) DESC LIMIT 60'
      )
      .all<{
        product_slug: string;
        views_7d: number;
        bookmark_count: number;
      }>();
    const map: Record<string, number> = {};
    for (const r of res.results || []) {
      map[r.product_slug] =
        Number(r.views_7d || 0) + Number(r.bookmark_count || 0) * 4;
    }
    return map;
  } catch {
    return {};
  }
}

export async function recordProfileEngagementInD1(params: {
  productSlug: string;
  eventType: 'view' | 'bookmark_add' | 'bookmark_remove';
}): Promise<void> {
  const db = await getD1Database();
  if (!db) return;
  try {
    await ensureEngagementTablesInD1(db);
    const v = params.eventType === 'view' ? 1 : 0;
    const b = params.eventType === 'bookmark_add' ? 1 : 0;
    if (params.eventType === 'bookmark_remove') {
      await db
        .prepare(
          "UPDATE profile_engagement SET bookmark_count = MAX(0, bookmark_count - 1), last_engaged_at = datetime('now') WHERE product_slug = ?"
        )
        .bind(params.productSlug)
        .run();
      return;
    }
    await db
      .prepare(
        `INSERT INTO profile_engagement (product_slug, views_7d, views_total, bookmark_count, last_engaged_at)
         VALUES (?, ?, ?, ?, datetime('now'))
         ON CONFLICT(product_slug) DO UPDATE SET
           views_7d = views_7d + ?,
           views_total = views_total + ?,
           bookmark_count = bookmark_count + ?,
           last_engaged_at = datetime('now')`
      )
      .bind(params.productSlug, v, v, b, v, v, b)
      .run();
  } catch {
    // non-fatal telemetry
  }
}

export async function getUserEngagementFromD1(userId: string): Promise<{
  bookmarks: string[];
  recentSlugs: string[];
  recentQueries: string[];
  categoryScores: Record<string, number>;
  reviewedSlugs: string[];
  reviewsCount: number;
  helpfulVotesTotal: number;
  repliesCount: number;
}> {
  const db = await getD1Database();
  const empty = {
    bookmarks: [] as string[],
    recentSlugs: [] as string[],
    recentQueries: [] as string[],
    categoryScores: {} as Record<string, number>,
    reviewedSlugs: [] as string[],
    reviewsCount: 0,
    helpfulVotesTotal: 0,
    repliesCount: 0,
  };
  if (!db) return empty;

  try {
    await ensureEngagementTablesInD1(db);
    const [bmRes, intRow, revRes] = await Promise.all([
      db
        .prepare('SELECT product_slug FROM user_bookmarks WHERE user_id = ? ORDER BY created_at DESC LIMIT 30')
        .bind(userId)
        .all<{ product_slug: string }>(),
      db
        .prepare(
          'SELECT categories_json, recent_slugs_json, recent_queries_json FROM user_interests WHERE user_id = ? LIMIT 1'
        )
        .bind(userId)
        .first<{
          categories_json: string;
          recent_slugs_json: string;
          recent_queries_json: string;
        }>(),
      db
        .prepare(
          "SELECT product_slug, helpful_count, reply_text FROM user_reviews WHERE user_id = ? AND status != 'deleted'"
        )
        .bind(userId)
        .all<{ product_slug: string; helpful_count: number; reply_text: string | null }>(),
    ]);

    const revRows = revRes.results || [];
    const reviewedSlugs = Array.from(new Set(revRows.map((r) => r.product_slug)));
    const helpfulVotesTotal = revRows.reduce((s, r) => s + Number(r.helpful_count || 0), 0);
    const repliesCount = revRows.filter((r) => Boolean(r.reply_text)).length;

    return {
      bookmarks: (bmRes.results || []).map((b) => b.product_slug),
      recentSlugs: intRow ? safeJsonParse<string[]>(intRow.recent_slugs_json, []) : [],
      recentQueries: intRow ? safeJsonParse<string[]>(intRow.recent_queries_json, []) : [],
      categoryScores: intRow
        ? safeJsonParse<Record<string, number>>(intRow.categories_json, {})
        : {},
      reviewedSlugs,
      reviewsCount: revRows.length,
      helpfulVotesTotal,
      repliesCount,
    };
  } catch {
    return empty;
  }
}

export async function syncUserEngagementInD1(params: {
  userId: string;
  bookmarks?: string[];
  recentSlugs?: string[];
  recentQueries?: string[];
  categoryScores?: Record<string, number>;
}): Promise<void> {
  const db = await getD1Database();
  if (!db) return;
  try {
    await ensureEngagementTablesInD1(db);
    const stmts: D1PreparedStatement[] = [
      db
        .prepare(
          `INSERT INTO user_interests (user_id, categories_json, recent_slugs_json, recent_queries_json, updated_at)
           VALUES (?, ?, ?, ?, datetime('now'))
           ON CONFLICT(user_id) DO UPDATE SET
             categories_json = excluded.categories_json,
             recent_slugs_json = excluded.recent_slugs_json,
             recent_queries_json = excluded.recent_queries_json,
             updated_at = datetime('now')`
        )
        .bind(
          params.userId,
          JSON.stringify(params.categoryScores || {}),
          JSON.stringify((params.recentSlugs || []).slice(0, 10)),
          JSON.stringify((params.recentQueries || []).slice(0, 6))
        ),
    ];

    for (const slug of (params.bookmarks || []).slice(0, 16)) {
      stmts.push(
        db
          .prepare('INSERT OR IGNORE INTO user_bookmarks (user_id, product_slug) VALUES (?, ?)')
          .bind(params.userId, slug)
      );
    }
    await db.batch(stmts);
  } catch {
    // ignore non-fatal sync error
  }
}

export async function toggleUserBookmarkInD1(
  userId: string,
  productSlug: string
): Promise<{ saved: boolean }> {
  const db = await getD1Database();
  if (!db) return { saved: false };
  await ensureEngagementTablesInD1(db);

  const existing = await db
    .prepare('SELECT product_slug FROM user_bookmarks WHERE user_id = ? AND product_slug = ? LIMIT 1')
    .bind(userId, productSlug)
    .first<{ product_slug: string }>();

  if (existing) {
    await db
      .prepare('DELETE FROM user_bookmarks WHERE user_id = ? AND product_slug = ?')
      .bind(userId, productSlug)
      .run();
    await recordProfileEngagementInD1({ productSlug, eventType: 'bookmark_remove' });
    return { saved: false };
  }

  await db
    .prepare('INSERT OR IGNORE INTO user_bookmarks (user_id, product_slug) VALUES (?, ?)')
    .bind(userId, productSlug)
    .run();
  await recordProfileEngagementInD1({ productSlug, eventType: 'bookmark_add' });
  return { saved: true };
}
