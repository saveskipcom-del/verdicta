import { NextResponse } from 'next/server';
import { getAdminDashboardDataFromD1, getD1Database } from '@/lib/d1';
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
