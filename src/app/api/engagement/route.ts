import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import {
  getD1Database,
  getTrendingProfileScoresFromD1,
  getUserEngagementFromD1,
  recordProfileEngagementInD1,
  syncUserEngagementInD1,
} from '@/lib/d1';
import { computeReviewerTier } from '@/lib/engagement';
import {
  checkD1RateLimit,
  getClientIp,
  sanitizeText,
  sha256Hex,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const [authUser, trendingScores] = await Promise.all([
      getAuthenticatedUser(request),
      getTrendingProfileScoresFromD1(),
    ]);

    if (!authUser) {
      return NextResponse.json({
        ok: true,
        authenticated: false,
        user: null,
        trendingScores,
        engagement: null,
        reviewerTier: null,
      });
    }

    const engagement = await getUserEngagementFromD1(authUser.id);
    const reviewerTier = computeReviewerTier(
      engagement.reviewsCount,
      engagement.helpfulVotesTotal
    );

    return NextResponse.json({
      ok: true,
      authenticated: true,
      user: {
        id: authUser.id,
        name: authUser.name,
        role: authUser.role,
        roleTitle: authUser.roleTitle,
      },
      trendingScores,
      engagement,
      reviewerTier,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to load engagement state.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));
    const rate = await checkD1RateLimit(db, 'engagement_event', ipHash, 120, 600);
    if (!rate.allowed) {
      return NextResponse.json({ ok: true, throttled: true });
    }

    const body = (await request.json()) as {
      type?: 'view' | 'compare' | 'sync';
      slug?: string;
      bookmarks?: string[];
      recentSlugs?: string[];
      recentQueries?: string[];
      categoryScores?: Record<string, number>;
    };

    const type = body?.type;
    const slug = sanitizeText(body?.slug, 80)
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '');

    if ((type === 'view' || type === 'compare') && slug) {
      await recordProfileEngagementInD1({ productSlug: slug, eventType: type });
    }

    const authUser = await getAuthenticatedUser(request);
    if (authUser && (type === 'sync' || body?.categoryScores || body?.recentSlugs)) {
      const cleanCategories: Record<string, number> = {};
      if (body.categoryScores && typeof body.categoryScores === 'object') {
        for (const [k, v] of Object.entries(body.categoryScores).slice(0, 8)) {
          const cleanKey = sanitizeText(k, 48).toLowerCase().replace(/[^a-z0-9-]/g, '');
          const num = Number(v);
          if (cleanKey && Number.isFinite(num) && num > 0) {
            cleanCategories[cleanKey] = Math.min(20, Math.round(num * 10) / 10);
          }
        }
      }
      const cleanSlugs = Array.isArray(body.recentSlugs)
        ? body.recentSlugs
            .map((s) => sanitizeText(s, 80).toLowerCase().replace(/[^a-z0-9-]/g, ''))
            .filter(Boolean)
            .slice(0, 10)
        : [];
      const cleanQueries = Array.isArray(body.recentQueries)
        ? body.recentQueries
            .map((q) => sanitizeText(q, 60))
            .filter(Boolean)
            .slice(0, 6)
        : [];
      const cleanBookmarks = Array.isArray(body.bookmarks)
        ? body.bookmarks
            .map((s) => sanitizeText(s, 80).toLowerCase().replace(/[^a-z0-9-]/g, ''))
            .filter(Boolean)
            .slice(0, 16)
        : [];

      await syncUserEngagementInD1({
        userId: authUser.id,
        bookmarks: cleanBookmarks,
        recentSlugs: cleanSlugs,
        recentQueries: cleanQueries,
        categoryScores: cleanCategories,
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Unable to record engagement event.' }, { status: 400 });
  }
}
