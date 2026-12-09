import { NextResponse } from 'next/server';
import { getD1Database, verifyUserEmailByTokenHashInD1 } from '@/lib/d1';
import { getClientIp, recordAuditLog, sanitizeText, sha256Hex } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const rawToken = sanitizeText(url.searchParams.get('token'), 128);
  const redirectBase = `${url.origin}/auth`;

  if (!rawToken || rawToken.length < 32) {
    return NextResponse.redirect(`${redirectBase}?verify_error=invalid`);
  }

  const tokenHash = await sha256Hex(rawToken);
  const user = await verifyUserEmailByTokenHashInD1(tokenHash);
  if (!user) {
    return NextResponse.redirect(`${redirectBase}?verify_error=expired`);
  }

  const db = await getD1Database();
  const ipHash = await sha256Hex(getClientIp(request));
  await recordAuditLog(db, {
    action: 'auth.email_verified',
    targetId: user.id,
    actor: user.email,
    ipHash,
  });

  return NextResponse.redirect(`${redirectBase}?verified=1`);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { token?: unknown };
    const rawToken = sanitizeText(body?.token, 128);
    if (!rawToken || rawToken.length < 32) {
      return NextResponse.json({ error: 'Invalid verification token.' }, { status: 400 });
    }

    const tokenHash = await sha256Hex(rawToken);
    const user = await verifyUserEmailByTokenHashInD1(tokenHash);
    if (!user) {
      return NextResponse.json(
        { error: 'Verification link is invalid or has expired.' },
        { status: 400 }
      );
    }

    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));
    await recordAuditLog(db, {
      action: 'auth.email_verified',
      targetId: user.id,
      actor: user.email,
      ipHash,
    });

    return NextResponse.json({ ok: true, user });
  } catch {
    return NextResponse.json({ error: 'Unable to verify email.' }, { status: 400 });
  }
}
