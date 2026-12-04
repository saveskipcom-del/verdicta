import { NextResponse } from 'next/server';
import {
  getClaimedSlugsForUserInD1,
  getD1Database,
  getUserByEmailWithPasswordInD1,
  linkBrowserReviewsToUserInD1,
} from '@/lib/d1';
import {
  buildUserSetCookieHeader,
  checkD1RateLimit,
  getAdminSecret,
  getClientIp,
  getExistingReviewerSession,
  isValidEmail,
  recordAuditLog,
  sanitizeText,
  sha256Hex,
  signUserSession,
  verifyPassword,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));
    const rate = await checkD1RateLimit(db, 'auth_login', ipHash, 12, 900);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please wait 15 minutes.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;
    const email = sanitizeText(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!isValidEmail(email) || !password) {
      return NextResponse.json(
        { error: 'Please enter both email and password.' },
        { status: 400 }
      );
    }

    const record = await getUserByEmailWithPasswordInD1(email);
    if (!record || !(await verifyPassword(password, record.passwordHash))) {
      await recordAuditLog(db, {
        action: 'auth.login_failed',
        actor: email,
        ipHash,
      });
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    if (record.user.status !== 'active') {
      return NextResponse.json(
        { error: 'This account has been suspended by moderation.' },
        { status: 403 }
      );
    }

    const signingSecret = await getAdminSecret();
    if (!signingSecret) {
      return NextResponse.json(
        { error: 'Authentication service is not configured yet.' },
        { status: 503 }
      );
    }

    const reviewerSession = await getExistingReviewerSession(request);
    if (reviewerSession?.reviewerHash) {
      await linkBrowserReviewsToUserInD1(record.user.id, reviewerSession.reviewerHash);
    }

    const sessionToken = await signUserSession(record.user.id, record.user.role, signingSecret);
    const claimedSlugs = await getClaimedSlugsForUserInD1(record.user.id);

    await recordAuditLog(db, {
      action: 'auth.login_success',
      targetId: record.user.id,
      actor: record.user.email,
      ipHash,
      details: { role: record.user.role },
    });

    const response = NextResponse.json({
      ok: true,
      user: record.user,
      claimedSlugs,
    });
    response.headers.set('Set-Cookie', buildUserSetCookieHeader(request, sessionToken));
    return response;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Login failed.' },
      { status: 400 }
    );
  }
}
