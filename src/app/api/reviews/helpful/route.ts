import { NextResponse } from 'next/server';
import { getD1Database, voteHelpfulReviewInD1 } from '@/lib/d1';
import { checkD1RateLimit, getClientIp, sanitizeText, sha256Hex } from '@/lib/security';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const reviewId = sanitizeText(body.reviewId, 80);
    if (!reviewId) {
      return NextResponse.json({ error: 'Review ID is required.' }, { status: 400 });
    }

    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));
    const rate = await checkD1RateLimit(db, 'helpful_vote', ipHash, 30, 900);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Voting rate limit exceeded. Try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const result = await voteHelpfulReviewInD1(reviewId, ipHash);
    return NextResponse.json({
      ok: true,
      reviewId,
      helpfulCount: result.helpfulCount,
      alreadyVoted: result.alreadyVoted,
    });
  } catch (err) {
    console.error(
      JSON.stringify({
        message: 'POST /api/reviews/helpful error',
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return NextResponse.json({ error: 'Could not record vote.' }, { status: 400 });
  }
}
