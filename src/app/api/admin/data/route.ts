import { NextResponse } from 'next/server';
import {
  deleteUserReviewAndRecalcInD1,
  dismissReviewFlagsInD1,
  getAdminDashboardDataFromD1,
  getD1Database,
  replyToReviewInD1,
} from '@/lib/d1';
import {
  ADMIN_COOKIE_NAME,
  getAdminSecret,
  getClientIp,
  getCookieFromRequest,
  recordAuditLog,
  sanitizeText,
  sha256Hex,
  verifyAdminSession,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

async function requireAdmin(request: Request): Promise<NextResponse | null> {
  const secret = await getAdminSecret();
  const token = getCookieFromRequest(request, ADMIN_COOKIE_NAME);
  const ok = await verifyAdminSession(token, secret);
  if (!ok) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return null;
}

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const data = await getAdminDashboardDataFromD1();
  return NextResponse.json({ ok: true, ...data });
}

export async function PATCH(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const db = await getD1Database();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const type = sanitizeText(body.type, 30);
    const id = sanitizeText(body.id, 80);
    const status = sanitizeText(body.status, 30);
    const ipHash = await sha256Hex(getClientIp(request));

    if (type === 'review' && id && ['published', 'hidden'].includes(status)) {
      await db.prepare('UPDATE user_reviews SET status = ? WHERE id = ?').bind(status, id).run();
      await recordAuditLog(db, {
        action: `admin.review_${status}`,
        targetId: id,
        actor: 'editor',
        ipHash,
      });
      return NextResponse.json({ ok: true, id, status });
    }

    if (type === 'review_verify' && id) {
      const verified = Boolean(body.verified);
      await db
        .prepare('UPDATE user_reviews SET verified = ? WHERE id = ?')
        .bind(verified ? 1 : 0, id)
        .run();
      await recordAuditLog(db, {
        action: verified ? 'admin.review_verified' : 'admin.review_unverified',
        targetId: id,
        actor: 'editor',
        ipHash,
      });
      return NextResponse.json({ ok: true, id, verified });
    }

    if (type === 'review_reply' && id) {
      const replyText = sanitizeText(body.replyText, 1500);
      const replyAuthor = sanitizeText(body.replyAuthor, 80);
      await replyToReviewInD1(id, replyText || null, replyAuthor || null);
      await recordAuditLog(db, {
        action: replyText ? 'admin.review_reply' : 'admin.review_reply_clear',
        targetId: id,
        actor: 'editor',
        ipHash,
        details: { replyAuthor: replyAuthor || 'Editorial & Profile Team' },
      });
      return NextResponse.json({ ok: true, id, replyText: replyText || null });
    }

    if (type === 'flag_dismiss' && id) {
      await dismissReviewFlagsInD1(id);
      await recordAuditLog(db, {
        action: 'admin.review_flags_dismiss',
        targetId: id,
        actor: 'editor',
        ipHash,
      });
      return NextResponse.json({ ok: true, id });
    }

    if (
      type === 'submission' &&
      id &&
      ['queued', 'in_review', 'published', 'rejected'].includes(status)
    ) {
      await db
        .prepare('UPDATE product_submissions SET status = ? WHERE id = ?')
        .bind(status, id)
        .run();
      await recordAuditLog(db, {
        action: `admin.submission_${status}`,
        targetId: id,
        actor: 'editor',
        ipHash,
      });
      return NextResponse.json({ ok: true, id, status });
    }

    return NextResponse.json({ error: 'Invalid moderation parameters.' }, { status: 400 });
  } catch (err) {
    console.error(
      JSON.stringify({
        message: 'PATCH /api/admin/data failed',
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return NextResponse.json({ error: 'Moderation update failed.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const db = await getD1Database();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const type = sanitizeText(searchParams.get('type'), 30);
    const id = sanitizeText(searchParams.get('id'), 80);
    const ipHash = await sha256Hex(getClientIp(request));

    if (type === 'review' && id) {
      await deleteUserReviewAndRecalcInD1(id);
      await recordAuditLog(db, {
        action: 'admin.review_delete',
        targetId: id,
        actor: 'editor',
        ipHash,
      });
      return NextResponse.json({ ok: true, deleted: id });
    }

    if (type === 'submission' && id) {
      await db.prepare('DELETE FROM product_submissions WHERE id = ?').bind(id).run();
      await recordAuditLog(db, {
        action: 'admin.submission_delete',
        targetId: id,
        actor: 'editor',
        ipHash,
      });
      return NextResponse.json({ ok: true, deleted: id });
    }

    if (type === 'subscriber' && id) {
      await db.prepare('DELETE FROM subscribers WHERE id = ?').bind(id).run();
      await recordAuditLog(db, {
        action: 'admin.subscriber_delete',
        targetId: id,
        actor: 'editor',
        ipHash,
      });
      return NextResponse.json({ ok: true, deleted: id });
    }

    if (type === 'rate_limits') {
      await db.prepare('DELETE FROM rate_limits').run();
      await recordAuditLog(db, {
        action: 'admin.rate_limits_cleared',
        actor: 'editor',
        ipHash,
      });
      return NextResponse.json({ ok: true, cleared: true });
    }

    return NextResponse.json({ error: 'Invalid delete target.' }, { status: 400 });
  } catch (err) {
    console.error(
      JSON.stringify({
        message: 'DELETE /api/admin/data failed',
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return NextResponse.json({ error: 'Delete operation failed.' }, { status: 500 });
  }
}
