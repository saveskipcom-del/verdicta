'use client';

import { useState } from 'react';
import { CATEGORIES, type CategorySlug, type ProductReview } from '@/data/reviews';
import type { AdminProductInput } from '@/lib/d1';

export interface ProductModalInitialValues {
  mode: 'create' | 'edit';
  product?: ProductReview;
  prefillAiDraft?: AdminProductInput;
  prefillSubmission?: {
    name: string;
    websiteUrl: string;
    category: CategorySlug;
    notes: string;
  };
}

interface AdminProductModalProps {
  initial: ProductModalInitialValues;
  allSlugs: string[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function AdminProductModal({
  initial,
  allSlugs,
  onClose,
  onSaved,
}: AdminProductModalProps) {
  const isEdit = initial.mode === 'edit' && Boolean(initial.product);
  const p = initial.product;
  const sub = initial.prefillSubmission;
  const ai = initial.prefillAiDraft;

  const [name, setName] = useState(p?.name || ai?.name || sub?.name || '');
  const [slug, setSlug] = useState(
    p?.slug ||
      ai?.slug ||
      (sub?.name
        ? sub.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
        : '')
  );
  const [category, setCategory] = useState<CategorySlug>(p?.category || ai?.category || sub?.category || 'saas');
  const [subCategory, setSubCategory] = useState(p?.subCategory || ai?.subCategory || 'SaaS Tool');
  const [editorialScore, setEditorialScore] = useState(String(p?.editorialScore ?? ai?.editorialScore ?? 8.8));
  const [startingPrice, setStartingPrice] = useState(p?.startingPrice || ai?.startingPrice || '$0 / mo');
  const [startingPriceNumeric, setStartingPriceNumeric] = useState(
    String(p?.startingPriceNumeric ?? ai?.startingPriceNumeric ?? 0)
  );
  const [hasFreeTier, setHasFreeTier] = useState(p?.hasFreeTier ?? ai?.hasFreeTier ?? true);
  const [isOpenSource, setIsOpenSource] = useState(p?.isOpenSource ?? ai?.isOpenSource ?? false);
  const [featured, setFeatured] = useState(p?.featured ?? ai?.featured ?? false);
  const [claimed, setClaimed] = useState(p?.claimed ?? ai?.claimed ?? false);
  const [badge, setBadge] = useState(p?.badge || ai?.badge || '');
  const [websiteUrl, setWebsiteUrl] = useState(p?.websiteUrl || ai?.websiteUrl || sub?.websiteUrl || 'https://');
  const [affiliateUrl, setAffiliateUrl] = useState(p?.affiliateUrl || ai?.affiliateUrl || '');
  const [platforms, setPlatforms] = useState(p?.platforms || ai?.platforms || 'Web, macOS, Windows');
  const [bestFor, setBestFor] = useState(p?.bestFor || ai?.bestFor || 'Product & engineering teams');
  const [tagline, setTagline] = useState(p?.tagline || ai?.tagline || '');
  const [summary, setSummary] = useState(p?.summary || ai?.summary || sub?.notes || '');
  const [editorialVerdict, setEditorialVerdict] = useState(p?.editorialVerdict || ai?.editorialVerdict || '');
  const [prosText, setProsText] = useState((p?.pros || ai?.pros || []).join('\n'));
  const [consText, setConsText] = useState((p?.cons || ai?.cons || []).join('\n'));
  const [benchmarksText, setBenchmarksText] = useState(
    (p?.benchmarks || ai?.benchmarks || [{ criterion: 'UI Latency', measuredResult: '45 ms avg', score: 9.0 }])
      .map((b) => `${b.criterion} | ${b.measuredResult} | ${b.score}`)
      .join('\n')
  );
  const [pricingTiersText, setPricingTiersText] = useState(
    (p?.pricingTiers || ai?.pricingTiers || [{ name: 'Free', price: '$0 / mo', notes: 'Core features' }])
      .map((t) => `${t.name} | ${t.price} | ${t.notes}`)
      .join('\n')
  );
  const [faqsText, setFaqsText] = useState(
    (p?.faqs || ai?.faqs || []).map((f) => `${f.question} | ${f.answer}`).join('\n')
  );
  const [longFormSections, setLongFormSections] = useState(
    p?.longFormSections || ai?.longFormSections || []
  );
  const [readTime, setReadTime] = useState(p?.readTime || ai?.readTime || '8 min read');
  const [heroImageAlt, setHeroImageAlt] = useState(p?.heroImageAlt || ai?.heroImageAlt || '');
  const [schemaCategory, setSchemaCategory] = useState(p?.schemaCategory || ai?.schemaCategory || 'WebApplication');
  const [primaryCompetitorSlug, setPrimaryCompetitorSlug] = useState(
    p?.primaryCompetitorSlug || ai?.primaryCompetitorSlug || allSlugs[0] || 'linear'
  );
  const [heroImageUrl, setHeroImageUrl] = useState(p?.heroImageUrl || ai?.heroImageUrl || '');
  const [saving, setSaving] = useState(false);
  const [aiFilling, setAiFilling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleNameChange(val: string) {
    setName(val);
    if (!isEdit) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
      );
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const pros = prosText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const cons = consText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const benchmarks = benchmarksText
      .split('\n')
      .map((line) => line.split('|').map((s) => s.trim()))
      .filter((parts) => parts.length >= 2 && parts[0])
      .map(([criterion, measuredResult, scoreStr]) => ({
        criterion,
        measuredResult,
        score: Number(scoreStr) || 8.5,
      }));
    const pricingTiers = pricingTiersText
      .split('\n')
      .map((line) => line.split('|').map((s) => s.trim()))
      .filter((parts) => parts.length >= 2 && parts[0])
      .map(([tName, price, notes]) => ({
        name: tName,
        price,
        notes: notes || '',
      }));
    const faqs = faqsText
      .split('\n')
      .map((line) => line.split('|').map((s) => s.trim()))
      .filter((parts) => parts.length >= 2 && parts[0] && parts[1])
      .map(([question, answer]) => ({ question, answer }));

    const payload = {
      name,
      slug,
      category,
      subCategory,
      editorialScore: Number(editorialScore),
      startingPrice,
      startingPriceNumeric: Number(startingPriceNumeric) || 0,
      hasFreeTier,
      isOpenSource,
      featured,
      claimed,
      badge,
      websiteUrl,
      affiliateUrl: affiliateUrl.trim() || undefined,
      platforms,
      bestFor,
      tagline: tagline || `${name} Review: Lab benchmarks and verdict`,
      summary,
      editorialVerdict: editorialVerdict || summary,
      pros,
      cons,
      benchmarks,
      pricingTiers,
      longFormSections,
      faqs,
      readTime,
      heroImageAlt: heroImageAlt || `${name} product overview`,
      schemaCategory,
      primaryCompetitorSlug,
      heroImageUrl,
    };

    try {
      const endpoint = isEdit ? `/api/admin/products/${p!.slug}` : '/api/admin/products';
      const method = isEdit ? 'PUT' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || 'Failed to save product.');
        return;
      }
      await onSaved();
      onClose();
    } catch {
      setError('Network error while saving product.');
    } finally {
      setSaving(false);
    }
  }

  async function handleModalAiFill() {
    if (!websiteUrl || websiteUrl === 'https://') {
      setError('Enter a valid Website URL first before running AI Auto-Fill.');
      return;
    }
    setAiFilling(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/ai-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: websiteUrl, autoSave: false }),
      });
      const json = (await res.json()) as {
        error?: string;
        draft?: AdminProductInput;
      };
      if (!res.ok || !json.draft) {
        setError(json.error || 'Gemini AI could not analyze this URL.');
        return;
      }
      const d = json.draft;
      setName(d.name);
      if (!isEdit) setSlug(d.slug);
      setCategory(d.category);
      setSubCategory(d.subCategory);
      setEditorialScore(String(d.editorialScore));
      setStartingPrice(d.startingPrice);
      setStartingPriceNumeric(String(d.startingPriceNumeric));
      setHasFreeTier(d.hasFreeTier);
      setIsOpenSource(d.isOpenSource);
      setBadge(d.badge || '');
      setWebsiteUrl(d.websiteUrl);
      setPlatforms(d.platforms);
      setBestFor(d.bestFor);
      setTagline(d.tagline);
      setSummary(d.summary);
      setEditorialVerdict(d.editorialVerdict);
      setProsText(d.pros.join('\n'));
      setConsText(d.cons.join('\n'));
      setBenchmarksText(
        d.benchmarks.map((b) => `${b.criterion} | ${b.measuredResult} | ${b.score}`).join('\n')
      );
      setPricingTiersText(
        d.pricingTiers.map((t) => `${t.name} | ${t.price} | ${t.notes}`).join('\n')
      );
      setFaqsText(d.faqs.map((f) => `${f.question} | ${f.answer}`).join('\n'));
      setLongFormSections(d.longFormSections || []);
      setReadTime(d.readTime || '8 min read');
      setHeroImageAlt(d.heroImageAlt || '');
      setSchemaCategory(d.schemaCategory || 'WebApplication');
      setPrimaryCompetitorSlug(d.primaryCompetitorSlug || allSlugs[0] || 'linear');
      setHeroImageUrl(d.heroImageUrl || '');
    } catch {
      setError('Network error while contacting Gemini AI endpoint.');
    } finally {
      setAiFilling(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? `Edit ${p?.name}` : 'Create Product Review'}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-3">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            {isEdit ? `Edit ${p?.name}` : 'Publish New Product Review'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded border border-light-outline-variant inline-flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {error && (
          <div className="p-gutter-sm rounded border border-light-error bg-light-error-container text-light-on-error-container font-body text-body-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm">Product Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm">URL Slug *</label>
              <input
                type="text"
                required
                disabled={isEdit}
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm font-mono disabled:opacity-60"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm">Editorial Score (0-10) *</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                required
                value={editorialScore}
                onChange={(e) => setEditorialScore(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategorySlug)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm">Sub-category</label>
              <input
                type="text"
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm"
              />
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <label className="font-label text-label-sm">Website URL *</label>
                {!isEdit && (
                  <button
                    type="button"
                    disabled={aiFilling}
                    onClick={handleModalAiFill}
                    className="font-label text-label-sm text-light-primary hover:underline disabled:opacity-50"
                  >
                    {aiFilling ? 'Fetching with Gemini...' : '✨ AI Auto-Fill'}
                  </button>
                )}
              </div>
              <input
                type="url"
                required
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm">
              Affiliate Link URL (Optional — overrides &ldquo;Visit&rdquo; button)
            </label>
            <input
              type="url"
              value={affiliateUrl}
              onChange={(e) => setAffiliateUrl(e.target.value)}
              placeholder="https://partner.example.com/?ref=verdicta (leave empty to use original Website URL)"
              className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm font-mono"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-gutter-md">
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm">Starting Price Label</label>
              <input
                type="text"
                value={startingPrice}
                onChange={(e) => setStartingPrice(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm font-mono"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm">Price Numeric ($)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={startingPriceNumeric}
                onChange={(e) => setStartingPriceNumeric(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm font-mono"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm">Editorial Badge</label>
              <input
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="e.g. Editor's Choice"
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm">Primary Competitor</label>
              <select
                value={primaryCompetitorSlug}
                onChange={(e) => setPrimaryCompetitorSlug(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm"
              >
                {allSlugs
                  .filter((s) => s !== slug)
                  .map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-gutter-lg">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hasFreeTier}
                onChange={(e) => setHasFreeTier(e.target.checked)}
                className="w-4 h-4 accent-light-primary"
              />
              <span className="font-label text-label-sm">Free tier available</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isOpenSource}
                onChange={(e) => setIsOpenSource(e.target.checked)}
                className="w-4 h-4 accent-light-primary"
              />
              <span className="font-label text-label-sm">Open source</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-4 h-4 accent-light-primary"
              />
              <span className="font-label text-label-sm">Featured on Homepage</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={claimed}
                onChange={(e) => setClaimed(e.target.checked)}
                className="w-4 h-4 accent-light-primary"
              />
              <span className="font-label text-label-sm">Claimed Profile</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm">Platforms</label>
              <input
                type="text"
                value={platforms}
                onChange={(e) => setPlatforms(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm">Best For</label>
              <input
                type="text"
                value={bestFor}
                onChange={(e) => setBestFor(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm">Headline Tagline (H1)</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder={`${name || 'Product'} Review: ...`}
              className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm">Short Summary *</label>
            <textarea
              rows={2}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm">Editorial Verdict</label>
            <textarea
              rows={2}
              value={editorialVerdict}
              onChange={(e) => setEditorialVerdict(e.target.value)}
              className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm">What we liked (one per line)</label>
              <textarea
                rows={3}
                value={prosText}
                onChange={(e) => setProsText(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm">Trade-offs (one per line)</label>
              <textarea
                rows={3}
                value={consText}
                onChange={(e) => setConsText(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm">
              Lab Benchmarks (format: Criterion | Measured Result | Score per line)
            </label>
            <textarea
              rows={3}
              value={benchmarksText}
              onChange={(e) => setBenchmarksText(e.target.value)}
              className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm font-mono"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm">
                Pricing Tiers (Name | Price | Notes)
              </label>
              <textarea
                rows={2}
                value={pricingTiersText}
                onChange={(e) => setPricingTiersText(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm font-mono"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm">FAQs (Question | Answer)</label>
              <textarea
                rows={2}
                value={faqsText}
                onChange={(e) => setFaqsText(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm">Hero Image URL (optional)</label>
            <input
              type="url"
              value={heroImageUrl}
              onChange={(e) => setHeroImageUrl(e.target.value)}
              placeholder="https://..."
              className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-1.5 text-body-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-gutter-sm pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded border border-light-outline-variant font-label text-label-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-60 font-label text-label-lg"
            >
              {saving ? 'Saving to D1...' : isEdit ? 'Save Changes' : 'Publish to D1'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
