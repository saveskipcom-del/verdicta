import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/auth';
import { getAllProductSummariesFromD1, getD1Database, upsertProductInD1 } from '@/lib/d1';
import { findDuplicateProfile, parseProductPayload } from '@/lib/admin-validation';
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
    const domain = new URL(input.websiteUrl).hostname.replace(/^www\./, '').toLowerCase();
    const existing = await getAllProductSummariesFromD1();
    const dup = findDuplicateProfile(existing, {
      domain,
      name: input.name,
      slug: input.slug,
    });
    if (dup) {
      return NextResponse.json(
        {
          error: `Duplicate profile blocked: ${dup.name} (${dup.websiteDomain}) already exists as /reviews/${dup.slug}.`,
        },
        { status: 409 }
      );
    }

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
