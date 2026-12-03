import { NextResponse } from 'next/server';
import { getD1Database } from '@/lib/d1';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = await getD1Database();
  if (!db) {
    return NextResponse.json({ ok: true, database: 'fallback', connected: false });
  }

  try {
    const row = await db
      .prepare('SELECT COUNT(*) as productsCount FROM products')
      .first<{ productsCount: number }>();
    return NextResponse.json({
      ok: true,
      database: 'verdictadb',
      connected: true,
      productsCount: row?.productsCount ?? 0,
    });
  } catch (err) {
    console.error(
      JSON.stringify({
        message: 'D1 health check failed',
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return NextResponse.json(
      { ok: false, database: 'verdictadb', connected: false },
      { status: 500 }
    );
  }
}
