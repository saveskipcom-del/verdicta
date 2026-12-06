import { NextResponse } from 'next/server';
import { getReviewPublicUrl } from '@/data/reviews';
import { canonicalizeDomainForDedupe, findDuplicateProfile } from '@/lib/admin-validation';
import { isAdminRequest } from '@/lib/auth';
import { getAllProductSummariesFromD1, getD1Database } from '@/lib/d1';
import {
  checkD1RateLimit,
  getClientIp,
  getGeminiApiKey,
  recordAuditLog,
  sanitizeText,
  sha256Hex,
} from '@/lib/security';
import {
  resolveRadarTimeframe,
  scanGoogleTrendsReviewOpportunities,
  type RadarTrendItem,
} from '@/lib/trends-radar';

export const dynamic = 'force-dynamic';

interface RadarTrendRow {
  id: string;
  geo: string;
  focus: string;
  timeframe?: string;
  topic: string;
  brand_name: string;
  target_url: string;
  domain: string;
  category: string;
  search_volume: string;
  volume_numeric: number;
  trend_velocity: string;
  source_signal: string;
  source_url: string | null;
  why_trending: string;
  opportunity_score: number;
  status: string;
  generated_slug: string | null;
  generated_review_url: string | null;
  scanned_at: string;
}

function mapRadarRow(
  row: RadarTrendRow,
  productsWithUrl: Array<{ slug: string; name: string; websiteDomain: string; reviewUrl: string }>
): RadarTrendItem {
  const domain = row.domain.toLowerCase();
  const match = findDuplicateProfile(productsWithUrl, {
    domain,
    name: row.brand_name,
  });
  const status =
    match || row.status === 'added'
      ? 'added'
      : row.status === 'dismissed'
      ? 'dismissed'
      : 'new';

  return {
    id: row.id,
    geo: row.geo,
    focus: row.focus,
    timeframe: resolveRadarTimeframe(row.timeframe).id,
    topic: row.topic,
    brandName: row.brand_name,
    targetUrl: row.target_url,
    domain,
    category: row.category as RadarTrendItem['category'],
    searchVolume: row.search_volume,
    volumeNumeric: Number(row.volume_numeric || 0),
    trendVelocity: row.trend_velocity,
    sourceSignal: row.source_signal,
    sourceUrl: row.source_url,
    whyTrending: row.why_trending,
    opportunityScore: Number(row.opportunity_score || 80),
    status,
    generatedSlug: match?.slug || row.generated_slug,
    generatedReviewUrl: match?.reviewUrl || row.generated_review_url,
    scannedAt: row.scanned_at,
    alreadyIndexed: Boolean(match),
    existingReviewUrl: match?.reviewUrl || null,
  };
}

export async function GET(request: Request) {
  const auth = await isAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [db, products, geminiKey] = await Promise.all([
    getD1Database(),
    getAllProductSummariesFromD1(),
    getGeminiApiKey(),
  ]);

  const productsWithUrl = products.map((p) => ({
    slug: p.slug,
    name: p.name,
    websiteDomain: p.websiteDomain,
    reviewUrl: getReviewPublicUrl(p),
  }));

  if (!db) {
    return NextResponse.json({
      ok: true,
      items: [],
      geminiConfigured: Boolean(geminiKey),
    });
  }

  try {
    const res = await db
      .prepare(
        "SELECT * FROM radar_trends WHERE status != 'dismissed' ORDER BY scanned_at DESC, opportunity_score DESC LIMIT 120"
      )
      .all<RadarTrendRow>();

    const deduped = new Map<string, RadarTrendItem>();
    const duplicateRowIds: string[] = [];
    for (const row of res.results || []) {
      const mapped = mapRadarRow(row, productsWithUrl);
      const key = canonicalizeDomainForDedupe(mapped.domain) || mapped.domain;
      const existing = deduped.get(key);
      if (!existing) {
        deduped.set(key, mapped);
      } else if (existing.status !== 'added' && mapped.status === 'added') {
        duplicateRowIds.push(existing.id);
        deduped.set(key, mapped);
      } else {
        duplicateRowIds.push(mapped.id);
      }
    }
    if (duplicateRowIds.length > 0) {
      await db
        .batch(duplicateRowIds.slice(0, 40).map((id) => db.prepare('DELETE FROM radar_trends WHERE id = ?').bind(id)))
        .catch(() => {});
    }
    const items = Array.from(deduped.values()).slice(0, 60);
    return NextResponse.json({
      ok: true,
      items,
      geminiConfigured: Boolean(geminiKey),
    });
  } catch {
    return NextResponse.json({
      ok: true,
      items: [],
      geminiConfigured: Boolean(geminiKey),
    });
  }
}

export async function POST(request: Request) {
  const auth = await isAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = await getD1Database();
  const ipHash = await sha256Hex(getClientIp(request));
  const rate = await checkD1RateLimit(db, 'admin_radar_scan', ipHash, 20, 900);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Radar scan rate limit reached. Try again in ${rate.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as {
      geo?: string;
      focus?: string;
      timeframe?: string;
      customQuery?: string;
    };
    const geo = sanitizeText(body.geo, 8).toUpperCase() || 'US';
    const focus = sanitizeText(body.focus, 32).toLowerCase() || 'all';
    const timeframe = resolveRadarTimeframe(sanitizeText(body.timeframe, 24)).id;
    const customQuery = sanitizeText(body.customQuery, 80);

    const [products, geminiApiKey] = await Promise.all([
      getAllProductSummariesFromD1(),
      getGeminiApiKey(),
    ]);

    const { items, signalStats } = await scanGoogleTrendsReviewOpportunities({
      geo,
      focus,
      timeframe,
      customQuery,
      geminiApiKey,
      existingDomains: products.map((p) => ({
        slug: p.slug,
        name: p.name,
        websiteDomain: p.websiteDomain,
        reviewUrl: getReviewPublicUrl(p),
      })),
    });

    let finalItems = items;
    if (db && items.length > 0) {
      try {
        const existingRes = await db
          .prepare("SELECT domain, status FROM radar_trends WHERE status IN ('added', 'dismissed')")
          .all<{ domain: string; status: string }>();
        const dismissedSet = new Set<string>();
        const addedSet = new Set<string>();
        for (const r of existingRes.results || []) {
          const k = canonicalizeDomainForDedupe(r.domain);
          if (r.status === 'dismissed') dismissedSet.add(k);
          if (r.status === 'added') addedSet.add(k);
        }

        finalItems = items.filter((item) => !dismissedSet.has(canonicalizeDomainForDedupe(item.domain)));

        const stmts: D1PreparedStatement[] = [
          db.prepare("DELETE FROM radar_trends WHERE status = 'new'"),
        ];
        for (const item of finalItems) {
          const domKey = canonicalizeDomainForDedupe(item.domain);
          if (addedSet.has(domKey) && item.status !== 'added') {
            continue;
          }
          stmts.push(
            db.prepare('DELETE FROM radar_trends WHERE LOWER(domain) = ?').bind(item.domain.toLowerCase()),
            db
              .prepare(
                `INSERT INTO radar_trends (
                  id, geo, focus, timeframe, topic, brand_name, target_url, domain, category,
                  search_volume, volume_numeric, trend_velocity, source_signal, source_url,
                  why_trending, opportunity_score, status, generated_slug, generated_review_url, scanned_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
              )
              .bind(
                item.id,
                item.geo,
                item.focus,
                item.timeframe,
                item.topic,
                item.brandName,
                item.targetUrl,
                item.domain,
                item.category,
                item.searchVolume,
                item.volumeNumeric,
                item.trendVelocity,
                item.sourceSignal,
                item.sourceUrl,
                item.whyTrending,
                item.opportunityScore,
                item.status,
                item.generatedSlug || null,
                item.generatedReviewUrl || null,
                item.scannedAt
              )
          );
        }
        await db.batch(stmts);
      } catch (err) {
        console.error(
          JSON.stringify({
            message: 'Radar D1 persistence warning',
            error: err instanceof Error ? err.message : String(err),
          })
        );
      }
    }

    await recordAuditLog(db, {
      action: 'admin.radar_scan',
      targetId: `${geo}:${focus}`,
      actor: auth.actor,
      ipHash,
      details: { ...signalStats, count: finalItems.length, customQuery: customQuery || null },
    });

    return NextResponse.json({
      ok: true,
      items: finalItems,
      signalStats,
      geminiConfigured: Boolean(geminiApiKey),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Radar scan failed.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await isAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = await getD1Database();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  const body = (await request.json()) as {
    id?: string;
    status?: 'new' | 'added' | 'dismissed';
    generatedSlug?: string;
    generatedReviewUrl?: string;
  };
  const id = sanitizeText(body.id, 80);
  const status = body.status === 'added' || body.status === 'dismissed' ? body.status : 'new';
  if (!id) {
    return NextResponse.json({ error: 'Radar item id is required.' }, { status: 400 });
  }

  await db
    .prepare(
      'UPDATE radar_trends SET status = ?, generated_slug = COALESCE(?, generated_slug), generated_review_url = COALESCE(?, generated_review_url) WHERE id = ?'
    )
    .bind(
      status,
      sanitizeText(body.generatedSlug, 80) || null,
      sanitizeText(body.generatedReviewUrl, 300) || null,
      id
    )
    .run();

  return NextResponse.json({ ok: true });
}
