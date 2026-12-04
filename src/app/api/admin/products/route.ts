import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/auth';
import { getD1Database, upsertProductInD1 } from '@/lib/d1';
import { parseProductPayload } from '@/lib/admin-validation';
import {
  getClientIp,
  recordAuditLog,
  sha256Hex,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await isAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const input = parseProductPayload(body);
    const saved = await upsertProductInD1(input, 'create');

    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));
    await recordAuditLog(db, {
      action: 'admin.product_create',
      targetId: saved.slug,
      actor: 'editor',
      ipHash,
      details: { name: saved.name, editorialScore: saved.editorialScore },
    });

    return NextResponse.json({ ok: true, product: saved }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to create product.' },
      { status: 400 }
    );
  }
}
