import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import {
  createProfileClaimInD1,
  getClaimedSlugsForUserInD1,
  getClaimsForUserInD1,
  getD1Database,
} from '@/lib/d1';
import {
  checkD1RateLimit,
  getClientIp,
  isValidEmail,
  recordAuditLog,
  sanitizeText,
  sha256Hex,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ ok: true, authenticated: false, claims: [], claimedSlugs: [] });
  }
  const [claims, claimedSlugs] = await Promise.all([
    getClaimsForUserInD1(user.id),
    getClaimedSlugsForUserInD1(user.id),
  ]);
  return NextResponse.json({ ok: true, authenticated: true, claims, claimedSlugs });
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json(
      { error: 'Please sign in or create an account to claim this profile.' },
      { status: 401 }
    );
  }

  try {
    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));
    const rate = await checkD1RateLimit(db, 'profile_claim', ipHash, 10, 900);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many claim requests. Please wait a few minutes.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;
    const productSlug = sanitizeText(body.profileSlug ?? body.productSlug, 80).toLowerCase();
    const workEmail = sanitizeText(body.workEmail, 160).toLowerCase();
    const companyRole = sanitizeText(body.companyRole, 80);
    const verificationMethod = body.verificationMethod === 'editorial' ? 'editorial' : 'dns';
    const notes = sanitizeText(body.notes, 800);

    if (!productSlug) {
      return NextResponse.json({ error: 'Please select a profile to claim.' }, { status: 400 });
    }
    if (!isValidEmail(workEmail)) {
      return NextResponse.json({ error: 'Please enter a valid work email address.' }, { status: 400 });
    }
    if (companyRole.length < 2) {
      return NextResponse.json(
        { error: 'Please enter your role or title at the company.' },
        { status: 400 }
      );
    }

    const claim = await createProfileClaimInD1({
      productSlug,
      userId: user.id,
      workEmail,
      companyRole,
      verificationMethod,
      notes,
    });

    await recordAuditLog(db, {
      action: 'claim.submit',
      targetId: claim.id,
      actor: user.email,
      ipHash,
      details: { productSlug, verificationMethod, workEmail },
    });

    return NextResponse.json({ ok: true, claim }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not submit profile claim.' },
      { status: 400 }
    );
  }
}
