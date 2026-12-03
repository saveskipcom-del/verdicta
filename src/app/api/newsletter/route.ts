import { NextResponse } from 'next/server';
import { getD1Database, subscribeNewsletterInD1 } from '@/lib/d1';
import {
  checkD1RateLimit,
  getClientIp,
  isValidEmail,
  recordAuditLog,
  sanitizeText,
  sha256Hex,
} from '@/lib/security';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const email = sanitizeText(body.email, 160).toLowerCase();
    const focusCategory = sanitizeText(body.focusCategory, 40) || 'all';

    if (!isValidEmail(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));
    const rate = await checkD1RateLimit(db, 'newsletter', ipHash, 6, 900);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many signup attempts. Please wait a few minutes.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const result = await subscribeNewsletterInD1(email, focusCategory);
    await recordAuditLog(db, {
      action: 'newsletter.subscribe',
      actor: 'public',
      ipHash,
      details: { focusCategory, status: result.status },
    });

    return NextResponse.json(
      {
        ok: true,
        status: result.status,
        message:
          result.status === 'already_subscribed'
            ? 'You are already subscribed to the weekly Verdicta Benchmark Digest.'
            : 'Subscribed! You will receive our next weekly lab teardown.',
      },
      { status: 201 }
    );
  } catch (err) {
    console.error(
      JSON.stringify({
        message: 'POST /api/newsletter error',
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return NextResponse.json({ error: 'Unable to subscribe right now.' }, { status: 500 });
  }
}
