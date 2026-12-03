import { NextResponse } from 'next/server';
import {
  getD1Database,
  getMyReviewsFromD1,
  getReviewerContextFromD1,
  upsertReviewerProfileInD1,
} from '@/lib/d1';
import {
  checkD1RateLimit,
  getClientIp,
  getExistingReviewerSession,
  resolveOrCreateReviewerSession,
  sanitizeText,
  sha256Hex,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const includeFull = url.searchParams.get('include') === 'reviews';

    const ipHash = await sha256Hex(getClientIp(request));
    const session = await getExistingReviewerSession(request);
    const reviewerHash = session?.reviewerHash || null;

    const context = await getReviewerContextFromD1({ reviewerHash, ipHash });
    const reviews =
      includeFull && reviewerHash ? await getMyReviewsFromD1(reviewerHash) : undefined;

    return NextResponse.json({
      ok: true,
      hasSession: Boolean(reviewerHash),
      profile: context.profile,
      ownedReviewIds: context.ownedReviewIds,
      votedReviewIds: context.votedReviewIds,
      flaggedReviewIds: context.flaggedReviewIds,
      ...(reviews !== undefined ? { reviews } : {}),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load reviewer session.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));
    const rate = await checkD1RateLimit(db, 'reviewer_profile', ipHash, 15, 900);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many profile updates. Please wait a few minutes.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = (await request.json()) as { displayName?: string; roleTitle?: string };
    const displayName = sanitizeText(body?.displayName, 80);
    const roleTitle = sanitizeText(body?.roleTitle, 80) || 'Verified User';

    if (displayName.length < 2) {
      return NextResponse.json(
        { error: 'Display name must be at least 2 characters.' },
        { status: 400 }
      );
    }

    const session = await resolveOrCreateReviewerSession(request);
    if (!session.reviewerHash) {
      return NextResponse.json(
        { error: 'Reviewer session service unavailable.' },
        { status: 503 }
      );
    }

    const profile = await upsertReviewerProfileInD1({
      reviewerHash: session.reviewerHash,
      displayName,
      roleTitle,
    });

    const response = NextResponse.json({ ok: true, profile });
    if (session.setCookieHeader) {
      response.headers.set('Set-Cookie', session.setCookieHeader);
    }
    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save reviewer profile.' },
      { status: 500 }
    );
  }
}
