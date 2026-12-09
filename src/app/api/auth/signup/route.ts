import { NextResponse } from 'next/server';
import { SITE_URL } from '@/data/reviews';
import {
  createUserInD1,
  getD1Database,
  linkBrowserReviewsToUserInD1,
} from '@/lib/d1';
import { sendSignupConfirmationEmail } from '@/lib/mailer';
import {
  buildUserSetCookieHeader,
  checkD1RateLimit,
  getAdminSecret,
  getClientIp,
  getExistingReviewerSession,
  hashPassword,
  isValidEmail,
  recordAuditLog,
  sanitizeText,
  sha256Hex,
  signUserSession,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));
    const rate = await checkD1RateLimit(db, 'auth_signup', ipHash, 10, 900);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many sign-up attempts. Please wait a few minutes.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;
    const name = sanitizeText(body.name, 80);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const roleTitle = sanitizeText(body.roleTitle, 80);
    const password = typeof body.password === 'string' ? body.password : '';
    const requestedRole = body.role === 'owner' ? 'owner' : 'user';

    if (name.length < 2) {
      return NextResponse.json({ error: 'Full name must be at least 2 characters.' }, { status: 400 });
    }
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (password.length < 8 || password.length > 128) {
      return NextResponse.json(
        { error: 'Password must be between 8 and 128 characters.' },
        { status: 400 }
      );
    }

    const signingSecret = await getAdminSecret();
    if (!signingSecret) {
      return NextResponse.json(
        { error: 'Authentication service is not configured yet.' },
        { status: 503 }
      );
    }

    const passwordHash = await hashPassword(password);
    const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
    const rawVerifyToken = Array.from(tokenBytes, (b) => b.toString(16).padStart(2, '0')).join('');
    const verificationTokenHash = await sha256Hex(rawVerifyToken);
    const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const user = await createUserInD1({
      email,
      name,
      roleTitle: roleTitle || (requestedRole === 'owner' ? 'Company Representative' : 'Community Member'),
      role: requestedRole,
      passwordHash,
      verificationTokenHash,
      verificationExpiresAt,
    });

    const reviewerSession = await getExistingReviewerSession(request);
    if (reviewerSession?.reviewerHash) {
      await linkBrowserReviewsToUserInD1(user.id, reviewerSession.reviewerHash);
    }

    const reqOrigin = (() => {
      try {
        const u = new URL(request.url);
        if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') {
          return u.origin;
        }
      } catch {
        // fallback
      }
      return SITE_URL;
    })();
    const verifyUrl = `${reqOrigin}/api/auth/verify-email?token=${encodeURIComponent(rawVerifyToken)}`;

    const mailResult = await sendSignupConfirmationEmail({
      to: user.email,
      name: user.name,
      verifyUrl,
    });

    const sessionToken = await signUserSession(user.id, user.role, signingSecret);

    await recordAuditLog(db, {
      action: 'auth.signup',
      targetId: user.id,
      actor: user.email,
      ipHash,
      details: {
        role: user.role,
        emailVerificationSent: mailResult.ok,
        ...(mailResult.ok ? {} : { emailError: mailResult.error }),
      },
    });

    const response = NextResponse.json(
      {
        ok: true,
        user,
        emailVerificationSent: mailResult.ok,
      },
      { status: 201 }
    );
    response.headers.set('Set-Cookie', buildUserSetCookieHeader(request, sessionToken));
    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sign-up failed.';
    const status = message.includes('already exists') ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
