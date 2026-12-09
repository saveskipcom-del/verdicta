import { CATEGORIES, type CategorySlug } from '@/data/reviews';
import type { AdminProductInput } from '@/lib/d1';
import { parseProductPayload } from '@/lib/admin-validation';
import { sanitizeText, validateSafeHttpUrl } from '@/lib/security';
import {
  evaluateSiteSafetyInput,
  evaluateSiteSafetyText,
  formatSafetyRejectionMessage,
} from '@/lib/site-safety';

export interface SiteTelemetry {
  httpStatus: number;
  ttfbMs: number;
  isHttps: boolean;
  redirected: boolean;
  securityHeaders: {
    hsts: boolean;
    csp: boolean;
    frameProtection: boolean;
    contentTypeOptions: boolean;
  };
  disclosures: {
    hasPrivacyPolicy: boolean;
    hasTermsOfService: boolean;
    hasPricingPage: boolean;
    hasContactOrAbout: boolean;
    hasStructuredData: boolean;
    hasCanonical: boolean;
  };
  probePerfScore: number;
  probeDisclosureScore: number | null;
}

export interface FirstVerdictBreakdown {
  modelVersion: '5.0';
  finalScore: number;
  telemetryApplied: boolean;
  pillars: Array<{
    key: 'trust' | 'security' | 'pricing' | 'utility' | 'reputation';
    label: string;
    weightPct: number;
    score: number;
    measuredResult: string;
  }>;
}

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
  telemetry: SiteTelemetry;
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
  const safety = evaluateSiteSafetyInput({ urlOrDomain: check.url });
  if (!safety.safe) {
    throw new Error(formatSafetyRejectionMessage(safety));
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
  latencyMs: number;
  redirected: boolean;
  headers: Headers | null;
}> {
  const startedAt = Date.now();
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
    const latencyMs = Math.max(1, Date.now() - startedAt);
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
      return {
        ok: false,
        finalUrl: res.url || url,
        html: '',
        status: res.status,
        latencyMs,
        redirected: res.redirected,
        headers: res.headers,
      };
    }
    const text = await res.text();
    return {
      ok: res.ok,
      finalUrl: res.url || url,
      html: text.slice(0, 250_000),
      status: res.status,
      latencyMs,
      redirected: res.redirected,
      headers: res.headers,
    };
  } catch {
    return {
      ok: false,
      finalUrl: url,
      html: '',
      status: 0,
      latencyMs: Math.max(1, Date.now() - startedAt),
      redirected: false,
      headers: null,
    };
  }
}

function measureLiveSiteTelemetry(params: {
  finalUrl: string;
  html: string;
  pricingHtml: string;
  status: number;
  latencyMs: number;
  redirected: boolean;
  headers: Headers | null;
  fetchSucceeded: boolean;
}): SiteTelemetry {
  const isHttps = params.finalUrl.toLowerCase().startsWith('https://');
  const h = params.headers;
  const cspHeader = h?.get('content-security-policy') || '';
  const securityHeaders = {
    hsts: Boolean(h?.get('strict-transport-security')),
    csp: Boolean(cspHeader),
    frameProtection:
      Boolean(h?.get('x-frame-options')) || /frame-ancestors/i.test(cspHeader),
    contentTypeOptions: /nosniff/i.test(h?.get('x-content-type-options') || ''),
  };

  const lowerHtml = params.html.toLowerCase();
  const hasPrivacyPolicy =
    /href=["'][^"']*privacy[^"']*["']|privacy policy/i.test(lowerHtml);
  const hasTermsOfService =
    /href=["'][^"']*(terms|tos|legal)[^"']*["']|terms of (service|use)/i.test(lowerHtml);
  const hasPricingPage =
    params.pricingHtml.length > 200 ||
    /href=["'][^"']*pricing[^"']*["']/i.test(lowerHtml);
  const hasContactOrAbout =
    /href=["'][^"']*(contact|about|support|help|company)[^"']*["']|mailto:/i.test(lowerHtml);
  const hasStructuredData = /type=["']application\/ld\+json["']/i.test(lowerHtml);
  const hasCanonical = /rel=["']canonical["']/i.test(lowerHtml);

  const disclosures = {
    hasPrivacyPolicy,
    hasTermsOfService,
    hasPricingPage,
    hasContactOrAbout,
    hasStructuredData,
    hasCanonical,
  };

  let probePerfScore = 5.0;
  if (params.fetchSucceeded) {
    let base = 7.4;
    if (params.latencyMs < 250) base += 1.9;
    else if (params.latencyMs < 500) base += 1.4;
    else if (params.latencyMs < 900) base += 0.9;
    else if (params.latencyMs < 1500) base += 0.4;

    if (isHttps) base += 0.2;
    if (securityHeaders.hsts) base += 0.15;
    if (securityHeaders.csp || securityHeaders.frameProtection) base += 0.15;
    probePerfScore = Number(Math.min(9.8, Math.max(4.0, base)).toFixed(1));
  } else if (params.status === 403) {
    probePerfScore = isHttps ? 6.5 : 4.5;
  } else if (params.status >= 500 || params.status === 0) {
    probePerfScore = 3.8;
  }

  let probeDisclosureScore: number | null = null;
  if (params.fetchSucceeded && params.html.length > 200) {
    let dScore = 3.2;
    if (isHttps) dScore += 1.8;
    if (hasPrivacyPolicy) dScore += 1.5;
    if (hasTermsOfService) dScore += 1.2;
    if (hasContactOrAbout) dScore += 1.0;
    if (hasPricingPage) dScore += 0.8;
    if (hasStructuredData || hasCanonical) dScore += 0.5;
    probeDisclosureScore = Number(Math.min(9.8, Math.max(2.0, dScore)).toFixed(1));
  }

  return {
    httpStatus: params.status,
    ttfbMs: params.latencyMs,
    isHttps,
    redirected: params.redirected,
    securityHeaders,
    disclosures,
    probePerfScore,
    probeDisclosureScore,
  };
}

/**
 * Crawls a target URL and optional /pricing page plus security/disclosure headers
 * to provide empirically grounded facts for the First Verdict rubric.
 */
export async function fetchWebsiteSnapshot(rawUrl: string): Promise<FetchedSiteSnapshot> {
  const normalizedInput = normalizeInputWebsiteUrl(rawUrl);
  const parsedInput = new URL(normalizedInput);
  const originPricingUrl = `${parsedInput.origin}/pricing`;

  const [homeRes, pricingRes] = await Promise.all([
    fetchHtmlWithTimeout(normalizedInput, 4500),
    parsedInput.pathname === '/pricing'
      ? Promise.resolve({
          ok: false,
          finalUrl: originPricingUrl,
          html: '',
          status: 0,
          latencyMs: 0,
          redirected: false,
          headers: null,
        })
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
  const telemetry = measureLiveSiteTelemetry({
    finalUrl,
    html,
    pricingHtml: pricingRes.html,
    status: homeRes.status,
    latencyMs: homeRes.latencyMs,
    redirected: homeRes.redirected,
    headers: homeRes.headers,
    fetchSucceeded: homeRes.ok && Boolean(html),
  });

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
        ? `Target returned HTTP ${homeRes.status} (${homeRes.latencyMs}ms); First Verdict synthesized from domain identity & analyst rubric.`
        : 'Target blocked direct edge probe; First Verdict synthesized from domain identity & analyst rubric.',
      telemetry,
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
  const titleText = sanitizeText(ogTitle || rawTitle || websiteDomain, 200);
  const descText = sanitizeText(metaDesc, 500);
  const bodyExcerpt = htmlToPlainText(html, 3500);
  const metaRating = extractMetaContent(html, 'name', 'rating');
  const contentSafety = evaluateSiteSafetyText(
    [titleText, descText, ...h1, ...h2, bodyExcerpt].filter(Boolean).join(' '),
    metaRating
  );
  if (!contentSafety.safe) {
    throw new Error(formatSafetyRejectionMessage(contentSafety));
  }

  return {
    normalizedUrl: finalUrl,
    websiteDomain,
    title: titleText,
    metaDescription: descText,
    ogSiteName: sanitizeText(ogSiteName, 120),
    ogImageUrl: resolveSafeHttpsImage(rawOgImage, finalUrl),
    headings: Array.from(new Set([...h1, ...h2])).slice(0, 8),
    bodyExcerpt,
    pricingExcerpt: pricingRes.html ? htmlToPlainText(pricingRes.html, 2000) : '',
    fetchSucceeded: homeRes.ok,
    fetchNote: homeRes.ok ? undefined : `HTTP ${homeRes.status} partial HTML read.`,
    telemetry,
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
  const t = snapshot.telemetry;
  const disclosureSummary = snapshot.fetchSucceeded
    ? [
        `HTTPS=${t.isHttps}`,
        `Privacy=${t.disclosures.hasPrivacyPolicy}`,
        `Terms=${t.disclosures.hasTermsOfService}`,
        `PricingLink=${t.disclosures.hasPricingPage}`,
        `Contact/About=${t.disclosures.hasContactOrAbout}`,
        `HSTS=${t.securityHeaders.hsts}`,
        `CSP=${t.securityHeaders.csp}`,
      ].join(', ')
    : `Edge probe blocked (HTTP ${t.httpStatus || 0}) — evaluate from verifiable domain reputation & claims quality`;

  return `You are Verdicta's Senior Technical Analyst creating Verdicta's First Verdict (Open Rubric v5.0) for a newly indexed website profile on Verdicta (verdicta.org).

Analyze the live telemetry and website snapshot below, evaluate all 5 First Verdict scoring pillars objectively, and return ONLY valid JSON matching the exact schema. No markdown fences, no commentary outside JSON.

LIVE EDGE PROBE TELEMETRY:
- HTTP Status: ${t.httpStatus || 'timeout/blocked'} (${t.ttfbMs}ms response time)
- Verified Disclosures & Security: ${disclosureSummary}
- Probe Performance Baseline: ${t.probePerfScore}/10
- Probe Disclosure Baseline: ${t.probeDisclosureScore !== null ? `${t.probeDisclosureScore}/10` : 'inconclusive (crawler blocked)'}

TARGET WEBSITE SNAPSHOT:
- Website URL: ${snapshot.normalizedUrl}
- Domain: ${snapshot.websiteDomain}
- Page Title: ${snapshot.title || '(unknown)'}
- Site Name (og:site_name): ${snapshot.ogSiteName || '(unknown)'}
- Meta Description: ${snapshot.metaDescription || '(none)'}
- Key Headings: ${snapshot.headings.join(' | ') || '(none)'}
- Homepage Text Excerpt: ${snapshot.bodyExcerpt || '(unavailable)'}
- Pricing Page Text Excerpt: ${snapshot.pricingExcerpt || '(unavailable)'}

REQUIRED JSON SCHEMA (Verdicta First Verdict Rubric v5.0):
{
  "name": "Short canonical brand/business/website name (2-40 chars, e.g. 'Figma', 'Stripe', 'Chewy')",
  "slug": "lowercase hyphenated url slug derived from brand name (e.g. 'figma', 'stripe', 'chewy')",
  "category": "MUST be exactly one of: ${categorySlugs}",
  "subCategory": "Pick the closest official specialty name inside the chosen category (e.g. 'Internet & Software', 'Banking & Money', 'Pet Stores', 'Malls & Marketplaces')",
  "tagline": "High-CTR SEO H1 headline starting cleanly with '<Name> Review (2026):' (~55-85 chars)",
  "summary": "Google SERP meta description sweet spot (135-160 chars) including <Name>, core value proposition, pricing cue, and who it serves",
  "editorialVerdict": "Concise, authoritative First Verdict summary explaining strengths, caveats, and who should trust or avoid it (max 650 chars)",
  "pillarScores": {
    "trustAndTransparency": { "score": 8.6, "evidence": "Legal policies, ownership identity & factual vs exaggerated claims check (max 90 chars)" },
    "securityAndPerformance": { "score": 8.9, "evidence": "HTTPS, response latency, technical stability & UI polish (max 90 chars)" },
    "pricingAndValue": { "score": 8.4, "evidence": "Pricing transparency, free tier/trial, refund & hidden-fee risk (max 90 chars)" },
    "coreUtilityAndDepth": { "score": 8.8, "evidence": "Core feature depth, workflow speed & onboarding quality (max 90 chars)" },
    "marketReputation": { "score": 8.7, "evidence": "Brand credibility, documentation/support & competitive moat (max 90 chars)" }
  },
  "startingPrice": "Concise starting price string, e.g. '$0 / mo', '$12 / seat / mo', or 'Custom / Quote-based'",
  "startingPriceNumeric": 0,
  "hasFreeTier": true,
  "isOpenSource": false,
  "platforms": "Comma-separated availability, e.g. 'Web, macOS, Windows, iOS, Android'",
  "bestFor": "Short ideal-customer description, e.g. 'Product teams & SaaS builders'",
  "badge": "Optional short editorial badge ('Top Rated', 'Editor Pick', or 'High Caution' if < 5.8, else '')",
  "readTime": "e.g. '8 min read'",
  "heroImageAlt": "Descriptive SEO alt text including brand name and offering",
  "pros": ["4-5 specific, concrete strengths for Google Pros snippet"],
  "cons": ["3-4 balanced, realistic trade-offs or risks for Google Cons snippet"],
  "pricingTiers": [
    { "name": "Free / Starter", "price": "$0 / mo", "notes": "Key limits and included features" },
    { "name": "Pro / Standard", "price": "$20 / mo", "notes": "Main paid tier highlights" },
    { "name": "Enterprise / Custom", "price": "Custom", "notes": "Dedicated SLA, security & volume terms" }
  ],
  "longFormSections": [
    { "heading": "Is <Name> Legit, Reliable & Worth It in 2026?", "body": "2 concise, factual paragraphs (~70-100 words total)" },
    { "heading": "<Name> Core Features, Strengths & Real-World Trade-offs", "body": "2 concise, factual paragraphs (~70-100 words total)" },
    { "heading": "<Name> Pricing Breakdown, Alternatives & First Verdict", "body": "2 concise, factual paragraphs (~70-90 words total)" }
  ],
  "faqs": [
    { "question": "Is <Name> legit and safe to use?", "answer": "Direct factual answer." },
    { "question": "How much does <Name> cost? Does it have a free plan?", "answer": "Direct factual answer." },
    { "question": "What are the main pros and cons of <Name>?", "answer": "Direct factual answer." },
    { "question": "What are the best alternatives to <Name>?", "answer": "Direct factual answer." }
  ],
  "primaryCompetitorSlug": "Pick the single closest slug from: ${existingSlugs.join(', ') || 'linear'}",
  "schemaCategory": "Choose appropriate Schema type: SoftwareApplication | WebApplication | FinancialService | Store | LocalBusiness | Organization | EducationalOrganization | MedicalOrganization",
  "safetyCheck": {
    "safe": true,
    "riskCategory": "none | adult_explicit | illegal_drugs | piracy_malware_fraud | weapons_extremism_harm | unlicensed_gambling_scam",
    "reason": "Empty string if safe, otherwise brief policy reason"
  }
}

CALIBRATION RULES (STRICT):
1. Choose "category" strictly from: ${categoryList}.
2. Score each pillar honestly on 1.0–9.8:
   - 8.8–9.6: Transparent leader, verifiable company & legal pages, clear public pricing, strong security, zero hype red flags.
   - 7.4–8.7: Credible tool/website with real utility and minor pricing/learning-curve trade-offs.
   - 5.5–7.3: Mixed/early-stage — unclear company ownership, missing pricing/refund clarity, or noticeable gaps.
   - 2.0–5.4: High caution — miracle/get-rich/unverified VSL claims, missing privacy/terms, hidden billing or broken service.
3. Replace <Name> placeholders with the actual brand/website name. Keep "summary" between 135 and 160 characters for Google SERP snippets.
4. Base facts on live telemetry & extracted text first; if pricing is unlisted, state "Custom / Quote-based" with startingPriceNumeric: 0.
5. STRICT BRAND SAFETY GATE: Set "safetyCheck.safe" to false if the site promotes or distributes pornography/adult explicit content, nudify/deepfake-nude tools, illegal drugs/controlled substances, piracy/warez/torrents, malware/cybercrime/carding/fake IDs, illegal weapons/self-harm/extremism, or unlicensed gambling/Ponzi scams.`;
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

function clampScore(raw: unknown, fallback = 7.5): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Number(Math.min(9.8, Math.max(1.0, num)).toFixed(1));
}

function computeWeightedFirstVerdict(
  parsed: Record<string, unknown>,
  snapshot: FetchedSiteSnapshot
): FirstVerdictBreakdown {
  const ps = (parsed.pillarScores as Record<string, unknown> | undefined) || {};
  const readPillar = (key: string, defaultEvidence: string, fallbackScore: number) => {
    const entry = (ps[key] as Record<string, unknown> | undefined) || {};
    return {
      score: clampScore(entry.score, fallbackScore),
      evidence: sanitizeText(entry.evidence, 90) || defaultEvidence,
    };
  };

  const t = snapshot.telemetry;
  const aiTrust = readPillar('trustAndTransparency', 'Domain disclosures & claims audit', 7.5);
  const aiSecurity = readPillar('securityAndPerformance', 'Transport security & edge responsiveness', 7.8);
  const aiPricing = readPillar('pricingAndValue', 'Plan structure & cost transparency', 7.5);
  const aiUtility = readPillar('coreUtilityAndDepth', 'Workflow capability & ergonomics', 7.8);
  const aiReputation = readPillar('marketReputation', 'Category standing & support clarity', 7.6);

  // Blend deterministic edge probe signals directly into Pillars 1 & 2 when HTML was reachable
  const p1Score =
    t.probeDisclosureScore !== null
      ? Number((0.4 * t.probeDisclosureScore + 0.6 * aiTrust.score).toFixed(1))
      : aiTrust.score;
  const p2Score = snapshot.fetchSucceeded
    ? Number((0.4 * t.probePerfScore + 0.6 * aiSecurity.score).toFixed(1))
    : aiSecurity.score;

  const disclosureFlags = [
    t.isHttps ? 'HTTPS' : 'No HTTPS',
    t.disclosures.hasPrivacyPolicy ? 'Privacy' : null,
    t.disclosures.hasTermsOfService ? 'Terms' : null,
    t.disclosures.hasPricingPage ? 'Pricing' : null,
  ].filter(Boolean);

  const p1Evidence =
    t.probeDisclosureScore !== null
      ? `${disclosureFlags.join(' · ')} — ${aiTrust.evidence}`.slice(0, 100)
      : aiTrust.evidence;

  const headerFlags = [
    snapshot.fetchSucceeded ? `${t.ttfbMs}ms TTFB` : `HTTP ${t.httpStatus || 0}`,
    t.securityHeaders.hsts ? 'HSTS' : null,
    t.securityHeaders.csp ? 'CSP' : null,
  ].filter(Boolean);

  const p2Evidence = `${headerFlags.join(' · ')} — ${aiSecurity.evidence}`.slice(0, 100);

  const weighted =
    0.25 * p1Score +
    0.2 * p2Score +
    0.2 * aiPricing.score +
    0.2 * aiUtility.score +
    0.15 * aiReputation.score;

  const finalScore = Number(Math.min(9.8, Math.max(1.0, weighted)).toFixed(1));

  return {
    modelVersion: '5.0',
    finalScore,
    telemetryApplied: snapshot.fetchSucceeded,
    pillars: [
      {
        key: 'trust',
        label: 'Trust & Legal Transparency (25%)',
        weightPct: 25,
        score: p1Score,
        measuredResult: p1Evidence,
      },
      {
        key: 'security',
        label: 'Security & Performance (20%)',
        weightPct: 20,
        score: p2Score,
        measuredResult: p2Evidence,
      },
      {
        key: 'pricing',
        label: 'Pricing Clarity & Value (20%)',
        weightPct: 20,
        score: aiPricing.score,
        measuredResult: aiPricing.evidence,
      },
      {
        key: 'utility',
        label: 'Core Utility & Depth (20%)',
        weightPct: 20,
        score: aiUtility.score,
        measuredResult: aiUtility.evidence,
      },
      {
        key: 'reputation',
        label: 'Legitimacy & Reputation (15%)',
        weightPct: 15,
        score: aiReputation.score,
        measuredResult: aiReputation.evidence,
      },
    ],
  };
}

/**
 * Fetches website metadata + live edge telemetry and generates a rubric-weighted
 * Verdicta First Verdict profile payload via Gemini.
 */
export async function generateProductReviewWithGemini(params: {
  rawUrl: string;
  geminiApiKey: string;
  existingSlugs: string[];
}): Promise<{
  input: AdminProductInput;
  snapshot: FetchedSiteSnapshot;
  breakdown: FirstVerdictBreakdown;
  modelUsed: string;
}> {
  const snapshot = await fetchWebsiteSnapshot(params.rawUrl);
  const prompt = buildGeminiPrompt(snapshot, params.existingSlugs);
  const { parsed, modelUsed } = await callGeminiJson(params.geminiApiKey, prompt);
  const aiSafety = parsed.safetyCheck as { safe?: unknown; riskCategory?: unknown; reason?: unknown } | undefined;
  if (aiSafety && aiSafety.safe === false) {
    const reason = sanitizeText(aiSafety.reason, 220) || 'Site flagged as unsafe or restricted under Verdicta Safety Policy.';
    throw new Error(`Blocked by Verdicta Safety Policy: ${reason}`);
  }
  const breakdown = computeWeightedFirstVerdict(parsed, snapshot);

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
      editorialScore: breakdown.finalScore,
      benchmarks: breakdown.pillars.map((p) => ({
        criterion: p.label,
        measuredResult: p.measuredResult,
        score: p.score,
      })),
      badge:
        breakdown.finalScore >= 8.9
          ? sanitizeText(parsed.badge, 60) || 'Top Rated'
          : breakdown.finalScore < 5.8
          ? 'High Caution'
          : sanitizeText(parsed.badge, 60),
      testDuration: snapshot.fetchSucceeded
        ? `First Verdict v5.0 · ${snapshot.telemetry.ttfbMs}ms Edge Probe`
        : 'First Verdict v5.0 · Rubric Baseline',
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
    breakdown,
    modelUsed,
  };
}
