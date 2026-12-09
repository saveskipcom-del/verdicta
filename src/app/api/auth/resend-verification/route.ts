import { NextResponse } from 'next/server';
import { SITE_URL } from '@/data/reviews';
import { getAuthenticatedUser } from '@/lib/auth';
import { getD1Database, setUserEmailVerificationTokenInD1 } from '@/lib/d1';
import { sendSignupConfirmationEmail } from '@/lib/mailer';
import { checkD1RateLimit, getClientIp, recordAuditLog, sha256Hex } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
  }

  if (user.emailVerified) {
    return NextResponse.json({ ok: true, alreadyVerified: true, message: 'Email is already confirmed.' });
  }

  const db = await getD1Database();
  const ipHash = await sha256Hex(getClientIp(request));
  const rate = await checkD1RateLimit(db, 'auth_resend_verify', `${ipHash}:${user.id}`, 3, 900);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Please wait ${rate.retryAfterSeconds}s before requesting another confirmation email.` },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
  const rawVerifyToken = Array.from(tokenBytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const tokenHash = await sha256Hex(rawVerifyToken);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  await setUserEmailVerificationTokenInD1({
    userId: user.id,
    tokenHash,
    expiresAt,
  });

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

  await recordAuditLog(db, {
    action: 'auth.resend_verification',
    targetId: user.id,
    actor: user.email,
    ipHash,
    details: { ok: mailResult.ok, ...(mailResult.ok ? {} : { error: mailResult.error }) },
  });

  if (!mailResult.ok) {
    const errText = mailResult.error || '';
    let clientMessage = 'Unable to send confirmation email right now. Please try again shortly.';
    if (errText.includes('not configured')) {
      clientMessage = 'Email service is not configured in production yet (missing Worker SMTP secrets).';
    } else if (/554|not verified|sandbox/i.test(errText)) {
      clientMessage =
        'Email delivery was rejected by the mail provider (check AWS SES sender/domain verification and Sandbox status).';
    }
    return NextResponse.json(
      { error: clientMessage },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: `Confirmation email sent to ${user.email}.`,
  });
}
