import { NextResponse } from 'next/server';
import { getD1Database } from '@/lib/d1';
import {
  ADMIN_COOKIE_NAME,
  checkD1RateLimit,
  constantTimeEqual,
  getAdminSecret,
  getClientIp,
  getCookieFromRequest,
  recordAuditLog,
  sanitizeText,
  sha256Hex,
  signAdminSession,
  verifyAdminSession,
} from '@/lib/security';

export async function GET(request: Request) {
  const secret = await getAdminSecret();
  const token = getCookieFromRequest(request, ADMIN_COOKIE_NAME);
  const authenticated = await verifyAdminSession(token, secret);
  return NextResponse.json({
    ok: true,
    configured: Boolean(secret),
    authenticated,
  });
}

export async function POST(request: Request) {
  const secret = await getAdminSecret();
  if (!secret) {
    return NextResponse.json(
      {
        error:
          'ADMIN_SECRET is not configured yet. Set it via `npx wrangler secret put ADMIN_SECRET`.',
      },
      { status: 503 }
    );
  }

  const db = await getD1Database();
  const ipHash = await sha256Hex(getClientIp(request));
  const rate = await checkD1RateLimit(db, 'admin_login', ipHash, 5, 900);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many login attempts. Please wait 15 minutes.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const passphrase = sanitizeText(body.secret, 256);

    const valid = await constantTimeEqual(passphrase, secret);
    if (!valid) {
      await recordAuditLog(db, {
        action: 'admin.login_failed',
        actor: 'anonymous',
        ipHash,
      });
      return NextResponse.json({ error: 'Invalid editorial secret.' }, { status: 401 });
    }

    const sessionToken = await signAdminSession(secret);
    await recordAuditLog(db, {
      action: 'admin.login_success',
      actor: 'editor',
      ipHash,
    });

    const response = NextResponse.json({ ok: true, authenticated: true });
    response.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: sessionToken,
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 8,
    });
    return response;
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true, authenticated: false });
  response.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return response;
}
