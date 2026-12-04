import { CATEGORIES, type CategorySlug } from '@/data/reviews';
import type { AdminProductInput } from '@/lib/d1';
import { parseProductPayload } from '@/lib/admin-validation';
import { sanitizeText, validateSafeHttpUrl } from '@/lib/security';

export interface FetchedSiteSnapshot {
  normalizedUrl: string;
  websiteDomain: string;
  title: string;
  metaDescription: string;
  ogSiteName: string;
  ogImageUrl: string | null;
  headings: string[];
  bodyExcerpt: string;
  pricingExcerpt: string;
  fetchSucceeded: boolean;
  fetchNote?: string;
}

const GEMINI_FREE_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'] as const;

export function normalizeInputWebsiteUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('Please enter a website URL (e.g. https://figma.com or stripe.com).');
  }
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const check = validateSafeHttpUrl(withScheme);
  if (!check.ok) {
    throw new Error(check.error);
  }
  return check.url;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMetaContent(html: string, attrName: 'name' | 'property', key: string): string {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const patternA = new RegExp(
    `<meta[^>]*\\b${attrName}\\s*=\\s*["']${escaped}["'][^>]*\\bcontent\\s*=\\s*["']([^"']*)["'][^>]*>`,
    'i'
  );
  const patternB = new RegExp(
    `<meta[^>]*\\bcontent\\s*=\\s*["']([^"']*)["'][^>]*\\b${attrName}\\s*=\\s*["']${escaped}["'][^>]*>`,
    'i'
  );
  const match = html.match(patternA) || html.match(patternB);
  return match?.[1] ? decodeHtmlEntities(match[1]) : '';
}

function extractTagTexts(html: string, tag: string, maxItems: number): string[] {
  const regex = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi');
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = regex.exec(html)) !== null && out.length < maxItems) {
    const clean = decodeHtmlEntities(m[1].replace(/<[^>]+>/g, ' '));
    if (clean && clean.length >= 3) {
      out.push(clean.slice(0, 140));
    }
  }
  return out;
}

function htmlToPlainText(html: string, maxChars: number): string {
  const stripped = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(stripped).slice(0, maxChars);
}

function resolveSafeHttpsImage(raw: string, baseUrl: string): string | null {
  if (!raw) return null;
  try {
    const resolved = new URL(raw, baseUrl);
    if (resolved.protocol !== 'https:') return null;
    const check = validateSafeHttpUrl(resolved.toString());
    return check.ok ? check.url.slice(0, 500) : null;
  } catch {
    return null;
  }
}

async function fetchHtmlWithTimeout(url: string, timeoutMs = 6000): Promise<{
  ok: boolean;
  finalUrl: string;
  html: string;
  status: number;
}> {
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        'User-Agent': 'VerdictaBot/1.0 (+https://verdicta.org)',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
      return { ok: false, finalUrl: res.url || url, html: '', status: res.status };
    }
    const text = await res.text();
    return { ok: res.ok, finalUrl: res.url || url, html: text.slice(0, 250_000), status: res.status };
  } catch {
    return { ok: false, finalUrl: url, html: '', status: 0 };
  }
}

/**
 * Crawls a target URL and optional /pricing page to give Gemini grounded facts.
 */
export async function fetchWebsiteSnapshot(rawUrl: string): Promise<FetchedSiteSnapshot> {
  const normalizedInput = normalizeInputWebsiteUrl(rawUrl);
  const parsedInput = new URL(normalizedInput);
  const originPricingUrl = `${parsedInput.origin}/pricing`;

  const [homeRes, pricingRes] = await Promise.all([
    fetchHtmlWithTimeout(normalizedInput, 4000),
    parsedInput.pathname === '/pricing'
      ? Promise.resolve({ ok: false, finalUrl: originPricingUrl, html: '', status: 0 })
      : fetchHtmlWithTimeout(originPricingUrl, 3000),
  ]);

  let finalUrl = normalizedInput;
  if (homeRes.finalUrl) {
    const finalCheck = validateSafeHttpUrl(homeRes.finalUrl);
    if (finalCheck.ok) {
      finalUrl = finalCheck.url;
    }
  }
  const websiteDomain = new URL(finalUrl).hostname.replace(/^www\./, '').toLowerCase();

  const html = homeRes.html;
  if (!html) {
    return {
      normalizedUrl: finalUrl,
      websiteDomain,
      title: websiteDomain,
      metaDescription: '',
      ogSiteName: '',
      ogImageUrl: null,
      headings: [],
      bodyExcerpt: '',
      pricingExcerpt: pricingRes.html ? htmlToPlainText(pricingRes.html, 2000) : '',
      fetchSucceeded: false,
      fetchNote: homeRes.status
        ? `Target returned HTTP ${homeRes.status}; synthesized from domain & URL.`
        : 'Target blocked direct crawler fetch; synthesized from domain & URL.',
    };
  }

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const rawTitle = titleMatch?.[1] ? decodeHtmlEntities(titleMatch[1]) : '';
  const ogTitle = extractMetaContent(html, 'property', 'og:title');
  const metaDesc =
    extractMetaContent(html, 'name', 'description') ||
    extractMetaContent(html, 'property', 'og:description');
  const ogSiteName = extractMetaContent(html, 'property', 'og:site_name');
  const rawOgImage =
    extractMetaContent(html, 'property', 'og:image') ||
    extractMetaContent(html, 'name', 'twitter:image');

  const h1 = extractTagTexts(html, 'h1', 3);
  const h2 = extractTagTexts(html, 'h2', 6);

  return {
    normalizedUrl: finalUrl,
    websiteDomain,
    title: sanitizeText(ogTitle || rawTitle || websiteDomain, 200),
    metaDescription: sanitizeText(metaDesc, 500),
    ogSiteName: sanitizeText(ogSiteName, 120),
    ogImageUrl: resolveSafeHttpsImage(rawOgImage, finalUrl),
    headings: Array.from(new Set([...h1, ...h2])).slice(0, 8),
    bodyExcerpt: htmlToPlainText(html, 3500),
    pricingExcerpt: pricingRes.html ? htmlToPlainText(pricingRes.html, 2000) : '',
    fetchSucceeded: homeRes.ok,
    fetchNote: homeRes.ok ? undefined : `HTTP ${homeRes.status} partial HTML read.`,
  };
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

function buildGeminiPrompt(
  snapshot: FetchedSiteSnapshot,
  existingSlugs: string[]
): string {
  const categorySlugs = CATEGORIES.map((c) => c.slug).join(' | ');
  const categoryList = CATEGORIES.map(
    (c) => `${c.slug} (${c.name}: ${c.subcategories.slice(0, 6).join(', ')})`
  ).join('; ');

  return `You are Verdicta's Senior Technical Analyst creating an independent, authoritative product/website review for Verdicta (verdicta.org).

Analyze the website snapshot below and return ONLY valid JSON matching the exact schema. No markdown fences, no commentary outside JSON.

TARGET WEBSITE SNAPSHOT:
- Website URL: ${snapshot.normalizedUrl}
- Domain: ${snapshot.websiteDomain}
- Page Title: ${snapshot.title || '(unknown)'}
- Site Name (og:site_name): ${snapshot.ogSiteName || '(unknown)'}
- Meta Description: ${snapshot.metaDescription || '(none)'}
- Key Headings: ${snapshot.headings.join(' | ') || '(none)'}
- Homepage Text Excerpt: ${snapshot.bodyExcerpt || '(unavailable)'}
- Pricing Page Text Excerpt: ${snapshot.pricingExcerpt || '(unavailable)'}

REQUIRED JSON SCHEMA (Optimized for Google Search Rich Snippets & E-E-A-T):
{
  "name": "Short canonical brand/business/website name (2-40 chars, e.g. 'Figma', 'Stripe', 'Chewy')",
  "slug": "lowercase hyphenated url slug derived from brand name (e.g. 'figma', 'stripe', 'chewy')",
  "category": "MUST be exactly one of: ${categorySlugs}",
  "subCategory": "Pick the closest official specialty name inside the chosen category (e.g. 'Internet & Software', 'Banking & Money', 'Pet Stores', 'Malls & Marketplaces')",
  "tagline": "High-CTR SEO H1 headline starting cleanly with '<Name> Review (2026):' (~55-85 chars, e.g. 'Figma Review (2026): Collaborative Design Pricing, Pros & Cons')",
  "summary": "Google SERP meta description sweet spot (135-160 chars) including <Name>, core value proposition, pricing cue, and who it serves",
  "editorialVerdict": "Concise, authoritative analyst verdict paragraph (max 650 chars)",
  "editorialScore": 8.8,
  "startingPrice": "Concise starting price string, e.g. '$0 / mo', '$12 / seat / mo', '$20 / mo', or 'Usage-based'",
  "startingPriceNumeric": 0,
  "hasFreeTier": true,
  "isOpenSource": false,
  "platforms": "Comma-separated availability, e.g. 'Web, macOS, Windows, iOS, Android'",
  "bestFor": "Short ideal-customer description, e.g. 'Product teams & SaaS builders'",
  "badge": "Optional short editorial badge like 'Editor Pick' or 'Top Rated' or empty string ''",
  "readTime": "e.g. '8 min read'",
  "heroImageAlt": "Descriptive SEO alt text including brand name and offering",
  "pros": ["4-5 specific, concrete strengths for Google Pros snippet"],
  "cons": ["3-4 balanced, realistic trade-offs for Google Cons snippet"],
  "benchmarks": [
    { "criterion": "Metric 1 (e.g. 'Onboarding & Ease of Use')", "measuredResult": "Concrete observation", "score": 9.0 },
    { "criterion": "Reliability & Support Speed", "measuredResult": "...", "score": 8.8 },
    { "criterion": "Pricing Transparency", "measuredResult": "...", "score": 8.6 },
    { "criterion": "Overall Customer Value", "measuredResult": "...", "score": 9.1 }
  ],
  "pricingTiers": [
    { "name": "Free / Starter", "price": "$0 / mo", "notes": "Key limits and included features" },
    { "name": "Pro / Standard", "price": "$20 / mo", "notes": "Main paid tier highlights" },
    { "name": "Enterprise / Custom", "price": "Custom", "notes": "Dedicated SLA, security & volume terms" }
  ],
  "longFormSections": [
    { "heading": "Is <Name> Legit, Reliable & Worth It in 2026?", "body": "2 concise, factual paragraphs (~70-100 words total)" },
    { "heading": "<Name> Core Features, Strengths & Real-World Trade-offs", "body": "2 concise, factual paragraphs (~70-100 words total)" },
    { "heading": "<Name> Pricing Breakdown, Alternatives & Final Verdict", "body": "2 concise, factual paragraphs (~70-90 words total)" }
  ],
  "faqs": [
    { "question": "Is <Name> legit and safe to use?", "answer": "Direct factual answer." },
    { "question": "How much does <Name> cost? Does it have a free plan?", "answer": "Direct factual answer." },
    { "question": "What are the main pros and cons of <Name>?", "answer": "Direct factual answer." },
    { "question": "What are the best alternatives to <Name>?", "answer": "Direct factual answer." }
  ],
  "primaryCompetitorSlug": "Pick the single closest slug from: ${existingSlugs.join(', ') || 'linear'}",
  "schemaCategory": "Choose appropriate Schema type: SoftwareApplication | WebApplication | FinancialService | Store | LocalBusiness | Organization | EducationalOrganization | MedicalOrganization"
}

RULES:
1. Choose "category" strictly from: ${categoryList}.
2. Replace <Name> placeholders with the actual brand/website name. Make "tagline" an authoritative SEO review H1 title formatted as "<Brand Name> Review (2026): <Clear Value/Verdict Hook>".
3. Keep "summary" between 135 and 160 characters so Google displays the full meta description cleanly without truncation.
4. Keep "editorialScore" realistic between 7.2 and 9.6 (one decimal place).
5. Base facts on the extracted website text first; if pricing is unlisted, estimate clearly or state "Custom / Quote-based" with startingPriceNumeric: 0.
6. Keep pros, cons, benchmarks, tiers, and FAQs factual, balanced, high-signal, and free of hype.`;
}

export async function callGeminiJson(
  apiKey: string,
  prompt: string
): Promise<{ parsed: Record<string, unknown>; modelUsed: string }> {
  let lastError = 'Gemini API request failed.';

  for (const model of GEMINI_FREE_MODELS) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: AbortSignal.timeout(45000),
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.35,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        lastError = `Gemini (${model}) returned HTTP ${res.status}: ${errText.slice(0, 220)}`;
        if (res.status === 429 || res.status >= 500 || res.status === 404) {
          continue;
        }
        throw new Error(lastError);
      }

      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const rawText = data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim();

      if (!rawText) {
        lastError = `Gemini (${model}) returned empty content.`;
        continue;
      }

      const cleaned = stripJsonCodeFences(rawText);
      const parsed = JSON.parse(cleaned) as Record<string, unknown>;
      return { parsed, modelUsed: model };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  throw new Error(lastError);
}

function buildSeoReviewTagline(name: string, rawTagline: unknown, subCategory: unknown): string {
  const cleanName = sanitizeText(name, 60) || 'Site';
  const raw = sanitizeText(rawTagline, 160);
  const lower = raw.toLowerCase();
  const nameLower = cleanName.toLowerCase();

  if (raw && lower.includes(nameLower) && /\breview\b/i.test(raw)) {
    return raw.slice(0, 140);
  }

  const cleanedHook = raw
    .replace(new RegExp(`^${cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*[:\\-–—]?\\s*`, 'i'), '')
    .replace(/^review\s*[:\\-–—]?\s*/i, '')
    .trim();

  const fallbackHook =
    sanitizeText(subCategory, 60)
      ? `${sanitizeText(subCategory, 60)} Verdict & Benchmarks`
      : 'Features, Pricing & Lab Verdict';

  return `${cleanName} Review: ${cleanedHook || fallbackHook}`.slice(0, 140);
}

/**
 * Fetches website metadata and generates a validated Verdicta product review payload via Gemini Free API.
 */
export async function generateProductReviewWithGemini(params: {
  rawUrl: string;
  geminiApiKey: string;
  existingSlugs: string[];
}): Promise<{
  input: AdminProductInput;
  snapshot: FetchedSiteSnapshot;
  modelUsed: string;
}> {
  const snapshot = await fetchWebsiteSnapshot(params.rawUrl);
  const prompt = buildGeminiPrompt(snapshot, params.existingSlugs);
  const { parsed, modelUsed } = await callGeminiJson(params.geminiApiKey, prompt);

  // Pick a non-colliding slug
  const existingSet = new Set(params.existingSlugs.map((s) => s.toLowerCase()));
  const rawBaseSlug = String(parsed.slug || snapshot.websiteDomain.split('.')[0] || 'site')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 68);
  let candidateSlug = rawBaseSlug || 'site-review';
  if (existingSet.has(candidateSlug)) {
    const domainSlug = snapshot.websiteDomain.replace(/\./g, '-').slice(0, 72);
    candidateSlug = !existingSet.has(domainSlug)
      ? domainSlug
      : `${rawBaseSlug.slice(0, 60)}-${Date.now().toString(36).slice(-4)}`;
  }

  const allowedCats = new Set<CategorySlug>(CATEGORIES.map((c) => c.slug));
  const rawCat = String(parsed.category || 'electronics-technology').toLowerCase() as CategorySlug;
  const safeCategory: CategorySlug = allowedCats.has(rawCat) ? rawCat : 'electronics-technology';

  const safeCompetitor =
    typeof parsed.primaryCompetitorSlug === 'string' &&
    existingSet.has(parsed.primaryCompetitorSlug.toLowerCase())
      ? parsed.primaryCompetitorSlug.toLowerCase()
      : params.existingSlugs[0] || 'linear';

  const resolvedName = sanitizeText(parsed.name, 80) || snapshot.websiteDomain;
  const seoTagline = buildSeoReviewTagline(resolvedName, parsed.tagline, parsed.subCategory);
  const normalizedSections = Array.isArray(parsed.longFormSections)
    ? parsed.longFormSections.map((s) => {
        const sec = s as { heading?: unknown; body?: unknown };
        const h = sanitizeText(sec.heading, 120);
        const seoHeading =
          h && !h.toLowerCase().includes(resolvedName.toLowerCase())
            ? `${resolvedName} ${h}`.slice(0, 120)
            : h;
        return { heading: seoHeading, body: sec.body };
      })
    : parsed.longFormSections;

  const normalizedPayload = parseProductPayload(
    {
      ...parsed,
      name: resolvedName,
      tagline: seoTagline,
      longFormSections: normalizedSections,
      heroImageAlt:
        sanitizeText(parsed.heroImageAlt, 160) ||
        `${resolvedName} (${snapshot.websiteDomain}) review interface`,
      slug: candidateSlug,
      category: safeCategory,
      websiteUrl: snapshot.normalizedUrl,
      heroImageUrl: snapshot.ogImageUrl || undefined,
      primaryCompetitorSlug: safeCompetitor,
      featured: false,
    },
    candidateSlug
  );

  return {
    input: normalizedPayload,
    snapshot,
    modelUsed,
  };
}
