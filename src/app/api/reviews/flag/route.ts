import { NextResponse } from 'next/server';
import { flagReviewInD1, getD1Database } from '@/lib/d1';
import {
  checkD1RateLimit,
  getClientIp,
  getExistingReviewerSession,
  recordAuditLog,
  sanitizeText,
  sha256Hex,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

const ALLOWED_REASONS = new Set([
  'Spam or fake review',
  'Not a genuine customer experience',
  'Harmful or abusive content',
  'Contains personal information',
  'Promotional link or conflict of interest',
]);

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      reviewId?: string;
      reason?: string;
      details?: string;
    };

    const reviewId = sanitizeText(body?.reviewId, 80);
    const rawReason = sanitizeText(body?.reason, 80);
    const details = sanitizeText(body?.details, 500);

    if (!reviewId || !ALLOWED_REASONS.has(rawReason)) {
      return NextResponse.json(
        { error: 'Please select a valid reason to report this review.' },
        { status: 400 }
      );
    }

    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));
    const rate = await checkD1RateLimit(db, 'review_flag', ipHash, 10, 900);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many report requests. Please wait a few minutes.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const session = await getExistingReviewerSession(request);
    const reporterHash = session?.reviewerHash || ipHash;

    const result = await flagReviewInD1({
      reviewId,
      reason: rawReason,
      details: details || undefined,
      reporterHash,
    });

    await recordAuditLog(db, {
      action: 'review.flag',
      targetId: reviewId,
      actor: 'community',
      ipHash,
      details: { reason: rawReason, alreadyFlagged: result.alreadyFlagged },
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to flag review.';
    return NextResponse.json(
      { error: msg },
      { status: msg.includes('not found') ? 404 : 500 }
    );
  }
}
