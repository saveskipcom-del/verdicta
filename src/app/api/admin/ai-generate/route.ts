import { NextResponse } from 'next/server';
import { getReviewPublicUrl } from '@/data/reviews';
import { isAdminRequest } from '@/lib/auth';
import {
  generateProductReviewWithGemini,
  normalizeInputWebsiteUrl,
} from '@/lib/ai-site-review';
import {
  getAllReviewsFromD1,
  getD1Database,
  upsertProductInD1,
} from '@/lib/d1';
import {
  checkD1RateLimit,
  getClientIp,
  getGeminiApiKey,
  recordAuditLog,
  sha256Hex,
} from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await isAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const geminiKey = await getGeminiApiKey();
  return NextResponse.json({ ok: true, geminiConfigured: Boolean(geminiKey) });
}

export async function POST(request: Request) {
  const auth = await isAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const geminiApiKey = await getGeminiApiKey();
  if (!geminiApiKey) {
    return NextResponse.json(
      {
        error:
          'GEMINI_API_KEY is not configured yet on this Worker. Add it via `npx wrangler secret put GEMINI_API_KEY`.',
      },
      { status: 503 }
    );
  }

  const db = await getD1Database();
  const ipHash = await sha256Hex(getClientIp(request));
  const rateCheck = await checkD1RateLimit(db, 'admin_ai_gen', ipHash, 30, 600);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error: `AI generation rate limit reached. Try again in ${rateCheck.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as {
      url?: string;
      autoSave?: boolean;
      overwrite?: boolean;
    };

    const normalizedUrl = normalizeInputWebsiteUrl(String(body.url || ''));
    const targetDomain = new URL(normalizedUrl).hostname.replace(/^www\./, '').toLowerCase();
    const autoSave = body.autoSave !== false;
    const overwrite = body.overwrite === true;

    const existingReviews = await getAllReviewsFromD1();
    const existingByDomain = existingReviews.find(
      (r) =>
        r.websiteDomain.toLowerCase() === targetDomain ||
        r.websiteDomain.toLowerCase().replace(/\./g, '-') === targetDomain.replace(/\./g, '-')
    );

    if (existingByDomain && autoSave && !overwrite) {
      return NextResponse.json(
        {
          error: `A review for ${existingByDomain.websiteDomain} (${existingByDomain.name}) already exists.`,
          duplicate: true,
          existingSlug: existingByDomain.slug,
          existingReviewUrl: getReviewPublicUrl(existingByDomain),
        },
        { status: 409 }
      );
    }

    const { input, snapshot, breakdown, modelUsed } = await generateProductReviewWithGemini({
      rawUrl: normalizedUrl,
      geminiApiKey,
      existingSlugs: existingReviews.map((r) => r.slug),
    });

    const finalInput =
      existingByDomain && overwrite
        ? {
            ...input,
            slug: existingByDomain.slug,
            affiliateUrl: existingByDomain.affiliateUrl,
          }
        : input;

    if (!autoSave) {
      return NextResponse.json({
        ok: true,
        saved: false,
        draft: finalInput,
        breakdown,
        reviewUrl: getReviewPublicUrl({
          slug: finalInput.slug,
          websiteDomain: snapshot.websiteDomain,
        }),
        modelUsed,
        fetchNote: snapshot.fetchNote,
      });
    }

    const saved = await upsertProductInD1(
      finalInput,
      existingByDomain && overwrite ? 'update' : 'create'
    );
    const reviewUrl = getReviewPublicUrl(saved);

    await recordAuditLog(db, {
      action:
        existingByDomain && overwrite
          ? 'admin.product_ai_update'
          : 'admin.product_ai_create',
      targetId: saved.slug,
      actor: 'editor',
      ipHash,
      details: {
        name: saved.name,
        websiteDomain: saved.websiteDomain,
        editorialScore: saved.editorialScore,
        modelUsed,
        fetchSucceeded: snapshot.fetchSucceeded,
        ttfbMs: snapshot.telemetry.ttfbMs,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        saved: true,
        product: saved,
        breakdown,
        reviewUrl,
        modelUsed,
        fetchNote: snapshot.fetchNote,
      },
      { status: existingByDomain && overwrite ? 200 : 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to generate AI site review.' },
      { status: 400 }
    );
  }
}
