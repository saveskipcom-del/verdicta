import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import { getD1Database, verifyClaimByDnsInD1 } from '@/lib/d1';
import { checkD1RateLimit, getClientIp, recordAuditLog, sanitizeText, sha256Hex } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));
    const rate = await checkD1RateLimit(db, 'claim_dns_verify', ipHash, 15, 900);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many DNS verification checks. Please wait a few minutes.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const { id } = await context.params;
    const claimId = sanitizeText(id, 80);
    const result = await verifyClaimByDnsInD1({ claimId, userId: user.id });

    if (result.verified) {
      await recordAuditLog(db, {
        action: 'claim.verified_dns',
        targetId: claimId,
        actor: user.email,
        ipHash,
        details: { domain: result.domain },
      });
    }

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'DNS verification failed.';
    const status = msg === 'Forbidden' ? 403 : msg === 'Claim not found' ? 404 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
