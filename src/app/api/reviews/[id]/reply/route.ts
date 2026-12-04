import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import { getD1Database, ownerReplyToReviewInD1 } from '@/lib/d1';
import {
  checkD1RateLimit,
  getClientIp,
  recordAuditLog,
  sanitizeText,
  sha256Hex,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json(
      { error: 'Please sign in as the verified profile owner or admin to reply.' },
      { status: 401 }
    );
  }

  try {
    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));
    const rate = await checkD1RateLimit(db, 'owner_reply', ipHash, 25, 900);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many reply requests. Please wait a few minutes.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const { id } = await context.params;
    const reviewId = sanitizeText(id, 80);
    const body = (await request.json()) as { replyText?: string; replyAuthor?: string };
    const replyText = sanitizeText(body.replyText, 1500);
    const replyAuthor = sanitizeText(body.replyAuthor, 80);

    const result = await ownerReplyToReviewInD1({
      reviewId,
      actorUserId: user.id,
      actorRole: user.role,
      replyText: replyText || null,
      replyAuthor: replyAuthor || undefined,
    });

    await recordAuditLog(db, {
      action: replyText ? 'owner.review_reply' : 'owner.review_reply_clear',
      targetId: reviewId,
      actor: user.email,
      ipHash,
      details: { productSlug: result.productSlug, role: user.role },
    });

    return NextResponse.json({ ok: true, review: result.review });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to post official reply.';
    const status = msg.includes('Only verified owners') ? 403 : msg === 'Review not found' ? 404 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
