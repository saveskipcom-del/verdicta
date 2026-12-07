import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/auth';
import { getD1Database, toggleUserBookmarkInD1 } from '@/lib/d1';
import {
  checkD1RateLimit,
  getClientIp,
  sanitizeText,
  sha256Hex,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const authUser = await getAuthenticatedUser(request);
    if (!authUser) {
      return NextResponse.json({ ok: true, persisted: false });
    }

    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));
    const rate = await checkD1RateLimit(db, 'user_bookmarks', ipHash, 60, 600);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Too many bookmark updates. Please wait a moment.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const body = (await request.json()) as { slug?: string };
    const slug = sanitizeText(body?.slug, 80)
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '');

    if (!slug) {
      return NextResponse.json({ error: 'Valid profile slug required.' }, { status: 400 });
    }

    const result = await toggleUserBookmarkInD1(authUser.id, slug);
    return NextResponse.json({ ok: true, persisted: true, saved: result.saved, slug });
  } catch {
    return NextResponse.json({ error: 'Unable to update bookmark.' }, { status: 500 });
  }
}
