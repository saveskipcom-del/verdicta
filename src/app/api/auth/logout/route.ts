import { NextResponse } from 'next/server';
import { buildClearUserCookieHeader } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const response = NextResponse.json({ ok: true });
  response.headers.set('Set-Cookie', buildClearUserCookieHeader(request));
  return response;
}
