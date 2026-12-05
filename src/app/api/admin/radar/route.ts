import { NextResponse } from 'next/server';
import { getReviewPublicUrl } from '@/data/reviews';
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
  existingByDomain: Map<string, { slug: string; reviewUrl: string }>
): RadarTrendItem {
  const domain = row.domain.toLowerCase();
  const match = existingByDomain.get(domain);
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

  const existingByDomain = new Map<string, { slug: string; reviewUrl: string }>();
  for (const p of products) {
    existingByDomain.set(p.websiteDomain.toLowerCase().replace(/^www\./, ''), {
      slug: p.slug,
      reviewUrl: getReviewPublicUrl(p),
    });
  }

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
        "SELECT * FROM radar_trends WHERE status != 'dismissed' ORDER BY scanned_at DESC, opportunity_score DESC LIMIT 60"
      )
      .all<RadarTrendRow>();

    const items = (res.results || []).map((row) => mapRadarRow(row, existingByDomain));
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
        websiteDomain: p.websiteDomain,
        reviewUrl: getReviewPublicUrl(p),
      })),
    });

    if (db && items.length > 0) {
      try {
        const stmts: D1PreparedStatement[] = [
          db.prepare("DELETE FROM radar_trends WHERE status = 'new'"),
        ];
        for (const item of items) {
          stmts.push(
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
      details: { ...signalStats, count: items.length, customQuery: customQuery || null },
    });

    return NextResponse.json({
      ok: true,
      items,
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
