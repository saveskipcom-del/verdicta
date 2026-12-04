import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import {
  deleteOwnReviewInD1,
  getD1Database,
  updateOwnReviewInD1,
} from '@/lib/d1';
import {
  checkD1RateLimit,
  getClientIp,
  getExistingReviewerSession,
  recordAuditLog,
  sanitizeText,
  sha256Hex,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const reviewId = sanitizeText(id, 80);
    const [session, authUser] = await Promise.all([
      getExistingReviewerSession(request),
      getAuthenticatedUser(request),
    ]);
    if (!session?.reviewerHash && !authUser) {
      return NextResponse.json(
        { error: 'Please sign in or use the original author browser to edit.' },
        { status: 401 }
      );
    }

    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));
    const rate = await checkD1RateLimit(db, 'review_edit', ipHash, 15, 900);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many edits. Please wait a few minutes.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;
    const title = sanitizeText(body.title, 120);
    const experienceDate = sanitizeText(body.experienceDate, 32);
    const pros = sanitizeText(body.pros, 300);
    const cons = sanitizeText(body.cons, 300);
    const recommended: boolean | null =
      body.recommended === true ? true : body.recommended === false ? false : null;
    const comment = sanitizeText(body.comment, 2000);
    const rating = Number(body.rating ?? 5);

    if (comment.length < 10) {
      return NextResponse.json(
        { error: 'Review comment must be at least 10 characters.' },
        { status: 400 }
      );
    }
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Rating must be between 1 and 5.' },
        { status: 400 }
      );
    }

    const updated = await updateOwnReviewInD1({
      reviewId,
      reviewerHash: session?.reviewerHash || null,
      userId: authUser?.id || null,
      rating,
      title: title || undefined,
      experienceDate: experienceDate || undefined,
      pros: pros || undefined,
      cons: cons || undefined,
      recommended,
      comment,
    });

    await recordAuditLog(db, {
      action: 'user_review.update',
      targetId: reviewId,
      actor: updated.review.author,
      ipHash,
      details: {
        productSlug: updated.productSlug,
        rating: updated.review.rating,
        recommended,
      },
    });

    return NextResponse.json({
      ok: true,
      review: updated.review,
      productRating: updated.productRating,
      productReviewCount: updated.productReviewCount,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Update failed';
    const status = msg === 'Forbidden' ? 403 : msg === 'Review not found' ? 404 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const reviewId = sanitizeText(id, 80);
    const [session, authUser] = await Promise.all([
      getExistingReviewerSession(request),
      getAuthenticatedUser(request),
    ]);
    if (!session?.reviewerHash && !authUser) {
      return NextResponse.json(
        { error: 'Please sign in or use the original author browser to delete.' },
        { status: 401 }
      );
    }

    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));
    const rate = await checkD1RateLimit(db, 'review_delete', ipHash, 15, 900);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many delete requests. Please wait a few minutes.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const result = await deleteOwnReviewInD1(reviewId, {
      reviewerHash: session?.reviewerHash || null,
      userId: authUser?.id || null,
    });

    await recordAuditLog(db, {
      action: 'user_review.delete_own',
      targetId: reviewId,
      actor: 'author',
      ipHash,
      details: { productSlug: result.productSlug },
    });

    return NextResponse.json({
      ok: true,
      id: reviewId,
      productSlug: result.productSlug,
      productRating: result.productRating,
      productReviewCount: result.productReviewCount,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Delete failed';
    const status = msg === 'Forbidden' ? 403 : msg === 'Review not found' ? 404 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
