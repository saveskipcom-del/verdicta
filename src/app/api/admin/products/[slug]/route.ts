import { NextResponse } from 'next/server';
import {
  deleteProductInD1,
  getD1Database,
  toggleProductFeaturedInD1,
  updateProductAffiliateUrlInD1,
  updateProductClaimedInD1,
  upsertProductInD1,
} from '@/lib/d1';
import { parseProductPayload } from '@/lib/admin-validation';
import {
  ADMIN_COOKIE_NAME,
  getAdminSecret,
  getClientIp,
  getCookieFromRequest,
  recordAuditLog,
  sanitizeText,
  sha256Hex,
  validateSafeHttpUrl,
  verifyAdminSession,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

async function checkAuth(request: Request) {
  const secret = await getAdminSecret();
  const token = getCookieFromRequest(request, ADMIN_COOKIE_NAME);
  return verifyAdminSession(token, secret);
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  if (!(await checkAuth(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { slug } = await params;
    const body = (await request.json()) as Record<string, unknown>;
    const input = parseProductPayload(body, slug);
    const saved = await upsertProductInD1(input, 'update');

    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));
    await recordAuditLog(db, {
      action: 'admin.product_update',
      targetId: saved.slug,
      actor: 'editor',
      ipHash,
      details: { name: saved.name, editorialScore: saved.editorialScore },
    });

    return NextResponse.json({ ok: true, product: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to update product.' },
      { status: 400 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  if (!(await checkAuth(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { slug } = await params;
    const body = (await request.json()) as Record<string, unknown>;
    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));

    if ('affiliateUrl' in body) {
      const rawAffiliate = sanitizeText(body.affiliateUrl, 512);
      let nextAffiliate: string | null = null;
      if (rawAffiliate) {
        const check = validateSafeHttpUrl(rawAffiliate);
        if (!check.ok) {
          return NextResponse.json({ error: check.error }, { status: 400 });
        }
        nextAffiliate = check.url;
      }

      await updateProductAffiliateUrlInD1(slug, nextAffiliate);
      await recordAuditLog(db, {
        action: 'admin.product_affiliate_update',
        targetId: slug,
        actor: 'editor',
        ipHash,
        details: { affiliateUrl: nextAffiliate },
      });

      return NextResponse.json({ ok: true, slug, affiliateUrl: nextAffiliate });
    }

    if ('claimed' in body) {
      const claimed = Boolean(body.claimed);
      await updateProductClaimedInD1(slug, claimed);
      await recordAuditLog(db, {
        action: claimed ? 'admin.profile_claim' : 'admin.profile_unclaim',
        targetId: slug,
        actor: 'editor',
        ipHash,
      });

      return NextResponse.json({ ok: true, slug, claimed });
    }

    const featured = Boolean(body.featured);
    await toggleProductFeaturedInD1(slug, featured);

    await recordAuditLog(db, {
      action: featured ? 'admin.product_feature' : 'admin.product_unfeature',
      targetId: slug,
      actor: 'editor',
      ipHash,
    });

    return NextResponse.json({ ok: true, slug, featured });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to update product.' },
      { status: 400 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  if (!(await checkAuth(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { slug } = await params;
    await deleteProductInD1(slug);

    const db = await getD1Database();
    const ipHash = await sha256Hex(getClientIp(request));
    await recordAuditLog(db, {
      action: 'admin.product_delete',
      targetId: slug,
      actor: 'editor',
      ipHash,
    });

    return NextResponse.json({ ok: true, deleted: slug });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to delete product.' },
      { status: 500 }
    );
  }
}
