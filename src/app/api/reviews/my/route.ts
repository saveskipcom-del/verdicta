import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import {
  getClaimedSlugsForUserInD1,
  getD1Database,
  getMyReviewsFromD1,
  getReviewerContextFromD1,
  updateUserProfileInD1,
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
    const [session, authUser] = await Promise.all([
      getExistingReviewerSession(request),
      getAuthenticatedUser(request),
    ]);
    const reviewerHash = session?.reviewerHash || null;
    const userId = authUser?.id || null;

    const [context, claimedSlugs] = await Promise.all([
      getReviewerContextFromD1({ reviewerHash, userId, ipHash }),
      userId ? getClaimedSlugsForUserInD1(userId) : Promise.resolve([] as string[]),
    ]);
    const reviews =
      includeFull && (reviewerHash || userId)
        ? await getMyReviewsFromD1({ reviewerHash, userId })
        : undefined;

    const profile =
      context.profile ||
      (authUser ? { displayName: authUser.name, roleTitle: authUser.roleTitle } : null);

    return NextResponse.json({
      ok: true,
      hasSession: Boolean(reviewerHash || userId),
      user: authUser,
      claimedSlugs,
      profile,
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
    const roleTitle = sanitizeText(body?.roleTitle, 80) || 'Community Member';

    if (displayName.length < 2) {
      return NextResponse.json(
        { error: 'Display name must be at least 2 characters.' },
        { status: 400 }
      );
    }

    const [session, authUser] = await Promise.all([
      resolveOrCreateReviewerSession(request),
      getAuthenticatedUser(request),
    ]);
    if (!session.reviewerHash && !authUser) {
      return NextResponse.json(
        { error: 'Reviewer session service unavailable.' },
        { status: 503 }
      );
    }

    if (authUser) {
      await updateUserProfileInD1({ userId: authUser.id, name: displayName, roleTitle });
    }
    const profile = session.reviewerHash
      ? await upsertReviewerProfileInD1({
          reviewerHash: session.reviewerHash,
          displayName,
          roleTitle,
        })
      : { displayName, roleTitle };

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
