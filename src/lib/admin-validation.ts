import { CATEGORIES, SITE_URL, type CategorySlug } from '@/data/reviews';
import type { AdminProductInput } from '@/lib/d1';
import { sanitizeText, validateSafeHttpUrl } from '@/lib/security';
import { evaluateSiteSafetyInput, formatSafetyRejectionMessage } from '@/lib/site-safety';

export function canonicalizeDomainForDedupe(rawHostOrUrl: string): string {
  let host = rawHostOrUrl.trim().toLowerCase();
  try {
    if (host.includes('://')) {
      host = new URL(host).hostname.toLowerCase();
    }
  } catch {
    // keep raw string
  }
  return host
    .replace(/^(www|app|m|mobile|web|portal|go|my)\./, '')
    .replace(/\.$/, '');
}

export function normalizeBrandKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function findDuplicateProfile<
  T extends { slug: string; name: string; websiteDomain: string }
>(
  existing: T[],
  candidate: { domain?: string; name?: string; slug?: string }
): T | undefined {
  const candDomainRaw = (candidate.domain || '').toLowerCase().replace(/^www\./, '');
  const candDomainCanon = canonicalizeDomainForDedupe(candDomainRaw);
  const candNameKey = candidate.name ? normalizeBrandKey(candidate.name) : '';
  const candSlug = (candidate.slug || '').toLowerCase();

  return existing.find((item) => {
    const itemDomainRaw = item.websiteDomain.toLowerCase().replace(/^www\./, '');
    const itemDomainCanon = canonicalizeDomainForDedupe(itemDomainRaw);
    if (candDomainRaw && itemDomainRaw === candDomainRaw) return true;
    if (candDomainCanon && itemDomainCanon === candDomainCanon) return true;
    if (candSlug && item.slug.toLowerCase() === candSlug) return true;
    if (candNameKey.length >= 4 && normalizeBrandKey(item.name) === candNameKey) return true;
    return false;
  });
}

export function parseProductPayload(
  body: Record<string, unknown>,
  forceSlug?: string
): AdminProductInput {
  const name = sanitizeText(body.name, 100);
  const rawSlug = forceSlug || sanitizeText(body.slug, 80);
  const slug = rawSlug
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (name.length < 2 || !slug || !/^[a-z0-9][a-z0-9-]{1,78}$/.test(slug)) {
    throw new Error(
      'Valid product name and URL slug (lowercase letters, numbers, hyphens) are required.'
    );
  }

  const category = sanitizeText(body.category, 48) as CategorySlug;
  const catMeta = CATEGORIES.find((c) => c.slug === category);
  if (!catMeta) {
    throw new Error('Invalid category.');
  }

  const urlCheck = validateSafeHttpUrl(String(body.websiteUrl || ''));
  if (!urlCheck.ok) {
    throw new Error(urlCheck.error);
  }

  const safety = evaluateSiteSafetyInput({
    urlOrDomain: urlCheck.url,
    name,
    notes: sanitizeText(body.tagline, 180),
  });
  if (!safety.safe) {
    throw new Error(formatSafetyRejectionMessage(safety));
  }

  const rawAffiliate = sanitizeText(body.affiliateUrl, 512);
  let affiliateUrl: string | undefined;
  if (rawAffiliate && rawAffiliate !== 'https://') {
    const affCheck = validateSafeHttpUrl(rawAffiliate);
    if (!affCheck.ok) {
      throw new Error(`Affiliate URL error: ${affCheck.error}`);
    }
    affiliateUrl = affCheck.url;
  }

  const editorialScore = Number(body.editorialScore ?? 8.5);
  if (!Number.isFinite(editorialScore) || editorialScore < 0 || editorialScore > 10) {
    throw new Error('Editorial score must be between 0 and 10.');
  }

  const startingPriceNumeric = Math.max(0, Number(body.startingPriceNumeric ?? 0) || 0);
  const pros = Array.isArray(body.pros)
    ? body.pros.map((p) => sanitizeText(p, 200)).filter(Boolean)
    : [];
  const cons = Array.isArray(body.cons)
    ? body.cons.map((c) => sanitizeText(c, 200)).filter(Boolean)
    : [];

  const benchmarks = Array.isArray(body.benchmarks)
    ? body.benchmarks
        .map((b) => {
          const item = b as Record<string, unknown>;
          return {
            criterion: sanitizeText(item.criterion, 80),
            measuredResult: sanitizeText(item.measuredResult, 100),
            score: Math.min(10, Math.max(0, Number(item.score ?? 8.5) || 0)),
          };
        })
        .filter((b) => b.criterion && b.measuredResult)
    : [];

  const pricingTiers = Array.isArray(body.pricingTiers)
    ? body.pricingTiers
        .map((t) => {
          const item = t as Record<string, unknown>;
          return {
            name: sanitizeText(item.name, 60),
            price: sanitizeText(item.price, 40),
            notes: sanitizeText(item.notes, 200),
          };
        })
        .filter((t) => t.name && t.price)
    : [];

  const faqs = Array.isArray(body.faqs)
    ? body.faqs
        .map((f) => {
          const item = f as Record<string, unknown>;
          return {
            question: sanitizeText(item.question, 200),
            answer: sanitizeText(item.answer, 600),
          };
        })
        .filter((f) => f.question && f.answer)
    : [];

  const longFormSections = Array.isArray(body.longFormSections)
    ? body.longFormSections
        .map((s) => {
          const item = s as Record<string, unknown>;
          return {
            heading: sanitizeText(item.heading, 120),
            body: sanitizeText(item.body, 2500),
          };
        })
        .filter((s) => s.heading && s.body)
    : [];

  const defaultHero = `${SITE_URL}/og-default.png`;

  const rawHero = sanitizeText(body.heroImageUrl, 512);
  const heroCheck = rawHero ? validateSafeHttpUrl(rawHero) : null;
  const heroImageUrl = heroCheck && heroCheck.ok ? heroCheck.url : defaultHero;

  return {
    slug,
    name,
    subCategory: sanitizeText(body.subCategory, 80) || catMeta.shortName,
    category,
    categoryLabel: catMeta.name,
    tagline: sanitizeText(body.tagline, 180) || `${name} Review (2026): Pricing, Pros, Cons & Verdict`,
    summary: sanitizeText(body.summary, 400) || `Independent evaluation, pricing, and verified user ratings for ${name}.`,
    editorialVerdict:
      sanitizeText(body.editorialVerdict, 1000) ||
      `${name} delivers solid capabilities in ${catMeta.name} based on Verdicta analysis.`,
    editorialScore: Number(editorialScore.toFixed(1)),
    startingPrice: sanitizeText(body.startingPrice, 40) || `$${startingPriceNumeric} / mo`,
    startingPriceNumeric,
    hasFreeTier: Boolean(body.hasFreeTier),
    isOpenSource: Boolean(body.isOpenSource),
    platforms: sanitizeText(body.platforms, 120) || 'Web',
    bestFor: sanitizeText(body.bestFor, 120) || 'Businesses & everyday users',
    websiteUrl: urlCheck.url,
    affiliateUrl,
    badge: sanitizeText(body.badge, 60) || undefined,
    featured: Boolean(body.featured),
    claimed: Boolean(body.claimed),
    readTime: sanitizeText(body.readTime, 30) || '8 min read',
    heroImageUrl,
    heroImageAlt: sanitizeText(body.heroImageAlt, 160) || `${name} verified profile and review overview`,
    pros: pros.length > 0 ? pros : ['Tested for speed and reliability in Verdicta Lab'],
    cons: cons.length > 0 ? cons : ['Pricing scales with advanced team features'],
    benchmarks:
      benchmarks.length > 0
        ? benchmarks
        : [{ criterion: 'Overall Lab Performance', measuredResult: 'Verified baseline', score: editorialScore }],
    pricingTiers:
      pricingTiers.length > 0
        ? pricingTiers
        : [
            {
              name: 'Starter',
              price: sanitizeText(body.startingPrice, 40) || '$0 / mo',
              notes: 'Standard entry tier',
            },
          ],
    longFormSections:
      longFormSections.length > 0
        ? longFormSections
        : [
            {
              heading: 'Verdicta Lab Summary',
              body:
                sanitizeText(body.editorialVerdict, 2500) ||
                `${name} completed independent lab testing.`,
            },
          ],
    faqs,
    primaryCompetitorSlug: sanitizeText(body.primaryCompetitorSlug, 80) || 'linear',
    schemaCategory: sanitizeText(body.schemaCategory, 60) || 'WebApplication',
    testDuration: sanitizeText(body.testDuration, 80) || undefined,
  };
}
