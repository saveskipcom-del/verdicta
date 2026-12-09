import { CATEGORIES, type CategorySlug } from '@/data/reviews';
import {
  canonicalizeDomainForDedupe,
  findDuplicateProfile,
  normalizeBrandKey,
} from '@/lib/admin-validation';
import { callGeminiJson } from '@/lib/ai-site-review';
import { sanitizeText, validateSafeHttpUrl } from '@/lib/security';
import { evaluateSiteSafetyInput } from '@/lib/site-safety';

export type RadarTimeframeId = 'now 4-H' | 'now 1-d' | 'now 7-d' | 'today 1-m' | 'today 12-m';

export const RADAR_TIMEFRAMES: ReadonlyArray<{
  id: RadarTimeframeId;
  label: string;
  shortLabel: string;
  newsWhen: string;
  windowSeconds: number;
}> = [
  { id: 'now 4-H', label: 'Past 4 Hours', shortLabel: '4h', newsWhen: '4h', windowSeconds: 4 * 3600 },
  { id: 'now 1-d', label: 'Past 24 Hours', shortLabel: '24h', newsWhen: '1d', windowSeconds: 24 * 3600 },
  { id: 'now 7-d', label: 'Past 7 Days', shortLabel: '7d', newsWhen: '7d', windowSeconds: 7 * 86400 },
  { id: 'today 1-m', label: 'Past 30 Days', shortLabel: '30d', newsWhen: '30d', windowSeconds: 30 * 86400 },
  { id: 'today 12-m', label: 'Past 12 Months', shortLabel: '12m', newsWhen: '1y', windowSeconds: 365 * 86400 },
];

export function resolveRadarTimeframe(raw?: string | null) {
  return RADAR_TIMEFRAMES.find((t) => t.id === raw) || RADAR_TIMEFRAMES[2];
}

export interface RadarTrendItem {
  id: string;
  geo: string;
  focus: string;
  timeframe: RadarTimeframeId;
  topic: string;
  brandName: string;
  targetUrl: string;
  domain: string;
  category: CategorySlug;
  searchVolume: string;
  volumeNumeric: number;
  trendVelocity: string;
  sourceSignal: string;
  sourceUrl: string | null;
  whyTrending: string;
  opportunityScore: number;
  status: 'new' | 'added' | 'dismissed';
  generatedSlug?: string | null;
  generatedReviewUrl?: string | null;
  scannedAt: string;
  alreadyIndexed?: boolean;
  existingReviewUrl?: string | null;
}

export interface LiveTrendSignalStats {
  googleTrendsRssCount: number;
  googleSuggestCount: number;
  googleNewsCount: number;
  hnTrendingCount: number;
  timeframeLabel: string;
  modelUsed: string;
}

export const RADAR_GEOS = [
  { code: 'US', label: 'United States (US)' },
  { code: 'GB', label: 'United Kingdom (UK)' },
  { code: 'IN', label: 'India (IN)' },
  { code: 'CA', label: 'Canada (CA)' },
  { code: 'AU', label: 'Australia (AU)' },
  { code: 'DE', label: 'Germany (DE)' },
] as const;

export const RADAR_FOCUSES = [
  { slug: 'all', label: 'All "Reviews" Topics' },
  { slug: 'electronics-technology', label: 'Electronics & Technology (AI, SaaS, Cloud)' },
  { slug: 'money-insurance', label: 'Money & Insurance (Fintech, Tax, Real Estate)' },
  { slug: 'shopping-fashion', label: 'Shopping & Fashion (Marketplaces, Retail)' },
  { slug: 'business-services', label: 'Business Services (B2B, Marketing, HR)' },
  { slug: 'health-medical', label: 'Health & Medical' },
  { slug: 'beauty-well-being', label: 'Beauty & Well-being' },
  { slug: 'travel-vacation', label: 'Travel & Vacation' },
  { slug: 'education-training', label: 'Education & Training' },
  { slug: 'home-services', label: 'Home Services & Home/Garden' },
  { slug: 'events-entertainment', label: 'Events, Gaming & Entertainment' },
  { slug: 'vehicles-transportation', label: 'Vehicles & Transportation' },
] as const;

const FOCUS_SUGGEST_SEEDS: Record<string, string[]> = {
  all: ['software tool review', 'ai app review', 'online service review 2026', 'best platform review'],
  'electronics-technology': ['ai tool review', 'software review 2026', 'cloud hosting review'],
  'money-insurance': ['banking app review', 'insurance company review', 'tax software review'],
  'shopping-fashion': ['online store review', 'ecommerce marketplace review', 'fashion brand review'],
  'business-services': ['saas crm review', 'marketing tool review', 'hr payroll platform review'],
  'health-medical': ['telehealth service review', 'clinic dental review', 'supplement review'],
  'beauty-well-being': ['skincare brand review', 'wellness clinic review', 'cosmetics review'],
  'travel-vacation': ['airline review 2026', 'hotel booking site review', 'travel agency review'],
  'education-training': ['online course platform review', 'language app review', 'bootcamp review'],
  'home-services': ['home repair service review', 'moving company review', 'home security review'],
  'events-entertainment': ['gaming platform review', 'streaming service review', 'ticketing site review'],
  'vehicles-transportation': ['auto dealer review', 'car rental review', 'ev vehicle review'],
};

const NEWS_AGGREGATOR_HOSTS = new Set([
  'news.google.com',
  'trends.google.com',
  'www.google.com',
  'youtube.com',
  'www.youtube.com',
  'reddit.com',
  'www.reddit.com',
  'en.wikipedia.org',
  'x.com',
  'twitter.com',
]);

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .trim();
}

function extractXmlTag(block: string, tagName: string): string {
  const escaped = tagName.replace(':', '\\:');
  const match = block.match(new RegExp(`<${escaped}[^>]*>([\\s\\S]*?)<\\/${escaped}>`, 'i'));
  return match ? decodeXmlEntities(match[1]) : '';
}

export function parseVolumeNumeric(label: string): number {
  const upper = label.toUpperCase().replace(/,/g, '');
  const m = upper.match(/(\d+(?:\.\d+)?)\s*([KMB])?/);
  if (!m) return 0;
  const num = Number(m[1]);
  if (!Number.isFinite(num)) return 0;
  const mult = m[2] === 'M' ? 1_000_000 : m[2] === 'K' ? 1_000 : m[2] === 'B' ? 1_000_000_000 : 1;
  return Math.round(num * mult);
}

interface GoogleTrendRssEntry {
  title: string;
  traffic: string;
  trafficNumeric: number;
  pubDate: string;
  newsTitle: string;
  newsUrl: string;
  newsSource: string;
}

async function fetchGoogleTrendsRss(
  geo: string,
  timeframe: RadarTimeframeId
): Promise<GoogleTrendRssEntry[]> {
  try {
    const res = await fetch(`https://trends.google.com/trending/rss?geo=${encodeURIComponent(geo)}`, {
      signal: AbortSignal.timeout(4500),
      headers: {
        'User-Agent': 'VerdictaRadar/1.0 (+https://verdicta.org)',
        Accept: 'application/rss+xml, application/xml, text/xml;q=0.9',
      },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
    const parsed: GoogleTrendRssEntry[] = [];
    const nowMs = Date.now();
    const maxAgeMs =
      timeframe === 'now 4-H'
        ? 8 * 3600 * 1000
        : timeframe === 'now 1-d'
        ? 30 * 3600 * 1000
        : Infinity;

    for (const block of items.slice(0, 25)) {
      const title = sanitizeText(extractXmlTag(block, 'title'), 120);
      if (!title) continue;
      const traffic = sanitizeText(extractXmlTag(block, 'ht:approx_traffic'), 32) || 'Trending';
      const pubDate = sanitizeText(extractXmlTag(block, 'pubDate'), 64);
      const newsBlockMatch = block.match(/<ht:news_item>[\s\S]*?<\/ht:news_item>/i);
      const newsBlock = newsBlockMatch ? newsBlockMatch[0] : '';
      const newsTitle = sanitizeText(extractXmlTag(newsBlock, 'ht:news_item_title'), 160);
      const newsUrl = sanitizeText(extractXmlTag(newsBlock, 'ht:news_item_url'), 400);
      const newsSource = sanitizeText(extractXmlTag(newsBlock, 'ht:news_item_source'), 60);

      if (Number.isFinite(maxAgeMs) && pubDate) {
        const parsedTime = Date.parse(pubDate);
        if (Number.isFinite(parsedTime) && nowMs - parsedTime > maxAgeMs && parsed.length >= 4) {
          continue;
        }
      }

      parsed.push({
        title,
        traffic,
        trafficNumeric: parseVolumeNumeric(traffic),
        pubDate,
        newsTitle,
        newsUrl,
        newsSource,
      });
    }
    return parsed.slice(0, 20);
  } catch {
    return [];
  }
}

async function fetchGoogleSuggestReviews(
  geo: string,
  focus: string,
  customQuery?: string
): Promise<string[]> {
  const seeds = [...(FOCUS_SUGGEST_SEEDS[focus] || FOCUS_SUGGEST_SEEDS.all)];
  if (customQuery?.trim()) {
    const q = sanitizeText(customQuery, 60);
    seeds.unshift(q.toLowerCase().includes('review') ? q : `${q} review`);
  }

  const results = await Promise.allSettled(
    seeds.slice(0, 4).map(async (q) => {
      const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=${encodeURIComponent(
        geo.toLowerCase()
      )}&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout(3500),
        headers: { 'User-Agent': 'VerdictaRadar/1.0 (+https://verdicta.org)' },
      });
      if (!res.ok) return [] as string[];
      const json = (await res.json()) as unknown[];
      return Array.isArray(json[1]) ? json[1].map((s) => String(s)) : [];
    })
  );

  const unique = new Set<string>();
  for (const r of results) {
    if (r.status === 'fulfilled') {
      for (const s of r.value) {
        const clean = sanitizeText(s, 100);
        if (clean) unique.add(clean);
      }
    }
  }
  return Array.from(unique).slice(0, 24);
}

interface NewsReviewSignal {
  title: string;
  link: string;
  pubDate: string;
}

async function fetchGoogleNewsReviewSignals(
  geo: string,
  focus: string,
  newsWhen: string,
  customQuery?: string
): Promise<NewsReviewSignal[]> {
  const qMap: Record<string, string> = {
    all: `"review" (AI OR SaaS OR software OR service OR platform) when:${newsWhen}`,
    'electronics-technology': `"review" ("AI tool" OR software OR app OR cloud) when:${newsWhen}`,
    'money-insurance': `"review" (fintech OR banking OR insurance OR mortgage) when:${newsWhen}`,
    'shopping-fashion': `"review" (marketplace OR retail OR fashion OR store) when:${newsWhen}`,
    'business-services': `"review" (B2B OR SaaS OR CRM OR marketing) when:${newsWhen}`,
    'health-medical': `"review" (telehealth OR clinic OR medical OR wellness) when:${newsWhen}`,
    'beauty-well-being': `"review" (skincare OR cosmetics OR salon OR spa) when:${newsWhen}`,
    'travel-vacation': `"review" (airline OR hotel OR resort OR booking) when:${newsWhen}`,
    'education-training': `"review" (course OR university OR learning app) when:${newsWhen}`,
    'home-services': `"review" (home service OR moving OR security OR plumbing) when:${newsWhen}`,
    'events-entertainment': `"review" (gaming OR streaming OR concert OR event) when:${newsWhen}`,
    'vehicles-transportation': `"review" (car OR EV OR auto rental OR motorcycle) when:${newsWhen}`,
  };
  const queryStr = customQuery?.trim()
    ? `${sanitizeText(customQuery, 60)} review when:${newsWhen}`
    : qMap[focus] || qMap.all;

  try {
    const res = await fetch(
      `https://news.google.com/rss/search?q=${encodeURIComponent(queryStr)}&hl=en-US&gl=${encodeURIComponent(
        geo
      )}&ceid=${encodeURIComponent(geo)}:en`,
      {
        signal: AbortSignal.timeout(4000),
        headers: { 'User-Agent': 'VerdictaRadar/1.0 (+https://verdicta.org)' },
      }
    );
    if (!res.ok) return [];
    const xml = await res.text();
    const items = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
    return items.slice(0, 12).map((block) => ({
      title: sanitizeText(extractXmlTag(block, 'title'), 160),
      link: sanitizeText(extractXmlTag(block, 'link'), 400),
      pubDate: sanitizeText(extractXmlTag(block, 'pubDate'), 64),
    }));
  } catch {
    return [];
  }
}

interface HnTrendHit {
  title: string;
  url: string;
  points: number;
  comments: number;
}

async function fetchHnTrendingTools(
  windowSeconds: number,
  customQuery?: string
): Promise<HnTrendHit[]> {
  const q = customQuery?.trim() ? sanitizeText(customQuery, 60) : 'review OR Show HN OR AI';
  const sinceEpoch = Math.floor(Date.now() / 1000) - windowSeconds;
  const minPoints = windowSeconds <= 86400 ? 5 : 25;
  const endpoint = windowSeconds <= 86400 ? 'search_by_date' : 'search';
  try {
    const res = await fetch(
      `https://hn.algolia.com/api/v1/${endpoint}?query=${encodeURIComponent(
        q
      )}&tags=story&numericFilters=points>${minPoints},created_at_i>${sinceEpoch}&hitsPerPage=12`,
      {
        signal: AbortSignal.timeout(3500),
        headers: { 'User-Agent': 'VerdictaRadar/1.0 (+https://verdicta.org)' },
      }
    );
    if (!res.ok) return [];
    const json = (await res.json()) as {
      hits?: Array<{ title?: string; url?: string; points?: number; num_comments?: number }>;
    };
    const out: HnTrendHit[] = [];
    for (const h of json.hits || []) {
      if (!h.url || !h.title) continue;
      try {
        const host = new URL(h.url).hostname.replace(/^www\./, '').toLowerCase();
        if (NEWS_AGGREGATOR_HOSTS.has(host)) continue;
      } catch {
        continue;
      }
      out.push({
        title: sanitizeText(h.title, 140),
        url: h.url,
        points: Number(h.points || 0),
        comments: Number(h.num_comments || 0),
      });
    }
    return out;
  } catch {
    return [];
  }
}

function normalizeCandidateItem(
  raw: Record<string, unknown>,
  geo: string,
  focus: string,
  timeframe: RadarTimeframeId,
  scannedAt: string,
  allowedCategories: Set<CategorySlug>
): Omit<RadarTrendItem, 'alreadyIndexed' | 'existingReviewUrl'> | null {
  const rawUrl = sanitizeText(raw.targetUrl, 300);
  if (!rawUrl) return null;
  const withScheme = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  const urlCheck = validateSafeHttpUrl(withScheme);
  if (!urlCheck.ok) return null;

  let domain = '';
  try {
    const parsed = new URL(urlCheck.url);
    domain = parsed.hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return null;
  }
  if (!domain || NEWS_AGGREGATOR_HOSTS.has(domain)) return null;

  const safety = evaluateSiteSafetyInput({
    urlOrDomain: domain,
    name: sanitizeText(raw.brandName, 60),
    notes: sanitizeText(raw.topic, 120),
  });
  if (!safety.safe) return null;

  const cleanTargetUrl = `https://${domain}`;
  const rawCat = sanitizeText(raw.category, 40).toLowerCase() as CategorySlug;
  const category: CategorySlug = allowedCategories.has(rawCat) ? rawCat : 'electronics-technology';
  const searchVolume = sanitizeText(raw.searchVolume, 48) || '5,000+ / mo';
  const volumeNumeric = Math.max(
    Number(raw.volumeNumeric || 0) || 0,
    parseVolumeNumeric(searchVolume)
  );
  const opportunityScore = Math.min(
    99,
    Math.max(45, Math.round(Number(raw.opportunityScore ?? 82)))
  );

  let safeSourceUrl: string | null = null;
  if (typeof raw.sourceUrl === 'string' && raw.sourceUrl.trim()) {
    const srcCheck = validateSafeHttpUrl(raw.sourceUrl.trim());
    if (srcCheck.ok) safeSourceUrl = srcCheck.url;
  }

  return {
    id: `rad-${crypto.randomUUID()}`,
    geo,
    focus,
    timeframe,
    topic: sanitizeText(raw.topic, 120) || `${domain} review`,
    brandName: sanitizeText(raw.brandName, 60) || domain.split('.')[0],
    targetUrl: cleanTargetUrl,
    domain,
    category,
    searchVolume,
    volumeNumeric,
    trendVelocity: sanitizeText(raw.trendVelocity, 48) || '+120% Rising',
    sourceSignal: sanitizeText(raw.sourceSignal, 48) || 'Google Trends Radar',
    sourceUrl: safeSourceUrl,
    whyTrending:
      sanitizeText(raw.whyTrending, 240) ||
      'High commercial "reviews" search intent detected across live Google search signals.',
    opportunityScore,
    status: 'new',
    generatedSlug: null,
    generatedReviewUrl: null,
    scannedAt,
  };
}

export async function scanGoogleTrendsReviewOpportunities(params: {
  geo: string;
  focus: string;
  timeframe?: string;
  customQuery?: string;
  geminiApiKey: string | null;
  existingDomains: Array<{ slug: string; name?: string; websiteDomain: string; reviewUrl: string }>;
}): Promise<{ items: RadarTrendItem[]; signalStats: LiveTrendSignalStats }> {
  const geo = RADAR_GEOS.some((g) => g.code === params.geo) ? params.geo : 'US';
  const focus = RADAR_FOCUSES.some((f) => f.slug === params.focus) ? params.focus : 'all';
  const tf = resolveRadarTimeframe(params.timeframe);
  const customQuery = sanitizeText(params.customQuery, 80);
  const scannedAt = new Date().toISOString().replace('T', ' ').slice(0, 19);

  const [trendsRss, suggestList, newsSignals, hnHits] = await Promise.all([
    fetchGoogleTrendsRss(geo, tf.id),
    fetchGoogleSuggestReviews(geo, focus, customQuery),
    fetchGoogleNewsReviewSignals(geo, focus, tf.newsWhen, customQuery),
    fetchHnTrendingTools(tf.windowSeconds, customQuery),
  ]);

  const existingByDomain = new Map<string, { slug: string; reviewUrl: string }>();
  for (const d of params.existingDomains) {
    existingByDomain.set(d.websiteDomain.toLowerCase().replace(/^www\./, ''), {
      slug: d.slug,
      reviewUrl: d.reviewUrl,
    });
  }

  const allowedCats = new Set<CategorySlug>(CATEGORIES.map((c) => c.slug));
  let candidates: Omit<RadarTrendItem, 'alreadyIndexed' | 'existingReviewUrl'>[] = [];
  let modelUsed = 'live-signal-fallback';

  if (params.geminiApiKey) {
    try {
      const catSlugs = CATEGORIES.map((c) => `${c.slug} (${c.name})`).join(', ');
      const prompt = `You are Verdicta's SEO & Google Trends Opportunity Analyst (verdicta.org).

Today's date: ${new Date().toISOString().slice(0, 10)}. Target region: ${geo}. Timeframe window: ${tf.label} (${tf.id}). Focus sector: ${focus}${
        customQuery ? `. Custom keyword seed: "${customQuery}"` : ''
      }.

Below are LIVE signals fetched moments ago from Google Trends Daily RSS, Google Search Autocomplete ("reviews" queries), Google News Reviews RSS, and Hacker News Trending Launches:

1. GOOGLE TRENDS DAILY RSS (${geo}):
${trendsRss
  .slice(0, 15)
  .map((t) => `- "${t.title}" | traffic: ${t.traffic} | news: ${t.newsTitle} (${t.newsUrl})`)
  .join('\n') || '(none returned)'}

2. GOOGLE AUTOCOMPLETE "REVIEWS" RISING QUERIES (${geo}):
${suggestList.map((s) => `- ${s}`).join('\n') || '(none returned)'}

3. GOOGLE NEWS LATEST REVIEWS HEADLINES (${geo}):
${newsSignals.slice(0, 10).map((n) => `- ${n.title} (${n.link})`).join('\n') || '(none returned)'}

4. TRENDING TECH LAUNCHES / SHOW HN:
${hnHits.slice(0, 10).map((h) => `- ${h.title} | ${h.url} | points=${h.points}, comments=${h.comments}`).join('\n') || '(none returned)'}

5. ALREADY INDEXED DOMAINS ON VERDICTA (avoid picking these unless super-viral breakout; prioritize MISSING websites/tools!):
${Array.from(existingByDomain.keys()).slice(0, 45).join(', ')}

TASK:
Identify 12 top trending commercial/software/website/AI/SaaS/fintech/e-commerce/security/devtool REVIEW opportunities with real buyer search demand right now.
- Every "targetUrl" MUST be the clean canonical homepage of the real product, platform, or website being reviewed (e.g. "https://cursor.com", "https://replit.com", "https://elevenlabs.io", "https://klingai.com", "https://beehiiv.com", "https://lovable.dev") — NEVER a news outlet like yahoo.com, nytimes.com, youtube.com, reddit.com, or google.com!
- Prioritize products matching the live Google Trends / Suggest / HN / News signals above AND rising review searches during the "${tf.label}" window in "${focus}" that are NOT yet on Verdicta.
- Return ONLY valid JSON (no markdown fences) matching this exact structure:
{
  "items": [
    {
      "topic": "Trending Google search query (e.g. 'Lovable dev review', 'Replit Agent reviews')",
      "brandName": "Canonical product or website name",
      "targetUrl": "https://canonicaldomain.com",
      "category": "Strictly one of: ${CATEGORIES.map((c) => c.slug).join(' | ')}",
      "searchVolume": "Google Trends traffic or est. monthly 'reviews' searches (e.g. '45K+ / mo' or '10K+ daily')",
      "volumeNumeric": 45000,
      "trendVelocity": "Concise velocity tag (e.g. '+310% Breakout', '20K+ Daily Peak', '+140% Rising')",
      "sourceSignal": "One of: Google Trends RSS | Google Suggest 'Reviews' | Google News Reviews | Trending Tech Launch",
      "sourceUrl": "Supporting news or Hacker News URL from signals above if relevant, else empty string ''",
      "whyTrending": "Concise 1-2 sentence explanation of why buyers are searching for reviews on this tool right now.",
      "opportunityScore": 92
    }
  ]
}
Categories: ${catSlugs}.`;

      const res = await callGeminiJson(params.geminiApiKey, prompt);
      modelUsed = res.modelUsed;
      const rawItems = Array.isArray(res.parsed?.items) ? res.parsed.items : [];
      for (const entry of rawItems) {
        if (!entry || typeof entry !== 'object') continue;
        const norm = normalizeCandidateItem(
          entry as Record<string, unknown>,
          geo,
          focus,
          tf.id,
          scannedAt,
          allowedCats
        );
        if (norm) candidates.push(norm);
      }
    } catch (err) {
      console.error(
        JSON.stringify({
          message: 'Radar Gemini enrichment failed, using deterministic live-signal fallback',
          error: err instanceof Error ? err.message : String(err),
        })
      );
    }
  }

  // Deterministic live-signal fallback if Gemini key unavailable or returned empty
  if (candidates.length === 0) {
    for (const h of hnHits.slice(0, 8)) {
      let host = '';
      try {
        host = new URL(h.url).hostname.replace(/^www\./, '').toLowerCase();
      } catch {
        continue;
      }
      const fallbackRaw: Record<string, unknown> = {
        topic: `${host.split('.')[0]} review`,
        brandName: host.split('.')[0].replace(/^./, (c) => c.toUpperCase()),
        targetUrl: `https://${host}`,
        category: focus === 'all' ? 'electronics-technology' : focus,
        searchVolume: `${Math.max(1000, h.points * 80).toLocaleString()} / mo`,
        volumeNumeric: Math.max(1000, h.points * 80),
        trendVelocity: `${h.points} pts · ${h.comments} comments`,
        sourceSignal: 'Trending Tech Launch',
        sourceUrl: h.url,
        whyTrending: h.title,
        opportunityScore: Math.min(95, 65 + Math.round(h.points / 15)),
      };
      const norm = normalizeCandidateItem(fallbackRaw, geo, focus, tf.id, scannedAt, allowedCats);
      if (norm) candidates.push(norm);
    }
  }

  // Deduplicate by canonical domain & brand name, and enrich against existing D1 catalog
  const existingProfiles = params.existingDomains.map((d) => ({
    slug: d.slug,
    name: d.name || d.slug,
    websiteDomain: d.websiteDomain,
    reviewUrl: d.reviewUrl,
  }));
  const dedupedMap = new Map<string, RadarTrendItem>();
  const seenBrands = new Set<string>();
  for (const item of candidates) {
    const domKey = canonicalizeDomainForDedupe(item.domain) || item.domain;
    const brandKey = normalizeBrandKey(item.brandName);
    if (dedupedMap.has(domKey)) continue;
    if (brandKey.length >= 4 && seenBrands.has(brandKey)) continue;
    if (brandKey.length >= 4) seenBrands.add(brandKey);

    const match = findDuplicateProfile(existingProfiles, {
      domain: item.domain,
      name: item.brandName,
    });
    dedupedMap.set(domKey, {
      ...item,
      status: match ? 'added' : 'new',
      generatedSlug: match?.slug || null,
      generatedReviewUrl: match?.reviewUrl || null,
      alreadyIndexed: Boolean(match),
      existingReviewUrl: match?.reviewUrl || null,
    });
  }

  const finalItems = Array.from(dedupedMap.values()).sort(
    (a, b) => b.opportunityScore - a.opportunityScore || b.volumeNumeric - a.volumeNumeric
  );

  return {
    items: finalItems,
    signalStats: {
      googleTrendsRssCount: trendsRss.length,
      googleSuggestCount: suggestList.length,
      googleNewsCount: newsSignals.length,
      hnTrendingCount: hnHits.length,
      timeframeLabel: tf.label,
      modelUsed,
    },
  };
}
