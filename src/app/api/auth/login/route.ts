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

const DUMMY_PBKDF2_HASH =
  'pbkdf2$100000$00112233445566778899aabbccddeeff$00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';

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

    if (!isValidEmail(email) || !password || password.length > 128) {
      return NextResponse.json(
        { error: 'Please enter a valid email and password.' },
        { status: 400 }
      );
    }

    const emailHash = await sha256Hex(email);
    const emailRate = await checkD1RateLimit(db, 'auth_login_email', emailHash, 8, 900);
    if (!emailRate.allowed) {
      return NextResponse.json(
        { error: 'Too many login attempts for this account. Please wait 15 minutes.' },
        { status: 429, headers: { 'Retry-After': String(emailRate.retryAfterSeconds) } }
      );
    }

    const record = await getUserByEmailWithPasswordInD1(email);
    const hashToCheck = record?.passwordHash || DUMMY_PBKDF2_HASH;
    const passwordMatches = await verifyPassword(password, hashToCheck);
    if (!record || !passwordMatches) {
      await recordAuditLog(db, {
        action: 'auth.login_failed',
        actor: emailHash.slice(0, 16),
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
  } catch {
    return NextResponse.json({ error: 'Login failed.' }, { status: 400 });
  }
}
