'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CATEGORIES, PRODUCT_REVIEWS, getReviewPublicUrl, type ProductReview } from '@/data/reviews';
import { RecaptchaV2 } from '@/components/RecaptchaV2';
import { InteractiveStarPicker } from '@/components/TrustStars';
import { ClaimProfileClient } from '@/components/ClaimProfileClient';

interface SubmitFormClientProps {
  initialMode: 'review' | 'product' | 'claim';
  initialProductSlug?: string;
  products?: ProductReview[];
}

export function SubmitFormClient({
  initialMode,
  initialProductSlug,
  products,
}: SubmitFormClientProps) {
  const catalog = products && products.length > 0 ? products : PRODUCT_REVIEWS;
  const matchedInitial =
    initialProductSlug && catalog.some((p) => p.slug === initialProductSlug)
      ? initialProductSlug
      : catalog[0]?.slug || 'linear';
  const [mode, setMode] = useState<'review' | 'product' | 'claim'>(initialMode);
  const [submitting, setSubmitting] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Review state
  const [productSlug, setProductSlug] = useState(matchedInitial);
  const [reviewTitle, setReviewTitle] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [rating, setRating] = useState(5);
  const [experienceDate, setExperienceDate] = useState(() =>
    new Date().toISOString().slice(0, 7)
  );
  const [pros, setPros] = useState('');
  const [cons, setCons] = useState('');
  const [recommended, setRecommended] = useState(true);
  const [comment, setComment] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/reviews/my')
      .then(
        (res) =>
          (res.ok ? res.json() : null) as Promise<{
            profile?: { displayName?: string; roleTitle?: string } | null;
          } | null>
      )
      .then((data) => {
        if (!active || !data?.profile?.displayName) return;
        setAuthorName((prev) => prev || data.profile?.displayName || '');
        setAuthorRole((prev) => prev || data.profile?.roleTitle || '');
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Product state
  const [productName, setProductName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]?.slug || 'saas');
  const [notes, setNotes] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  const [recaptchaReset, setRecaptchaReset] = useState(0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === 'review' && !recaptchaToken) {
      setErrorMessage('Please complete the Google reCAPTCHA verification before submitting.');
      return;
    }
    setSubmitting(true);
    setResultMessage(null);
    setErrorMessage(null);

    try {
      const payload =
        mode === 'review'
          ? {
              mode,
              productSlug,
              title: reviewTitle.trim() || undefined,
              authorName,
              authorRole,
              rating,
              experienceDate,
              pros: pros.trim() || undefined,
              cons: cons.trim() || undefined,
              recommended,
              comment,
              website_confirm: honeypot,
              recaptchaToken,
            }
          : { mode, productName, websiteUrl, category, notes, website_confirm: honeypot };

      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        setErrorMessage(data.error || 'Submission failed.');
        if (mode === 'review') setRecaptchaReset((n) => n + 1);
      } else {
        setResultMessage(data.message || 'Submitted.');
        if (mode === 'review') {
          setReviewTitle('');
          setPros('');
          setCons('');
          setRecommended(true);
          setComment('');
          setRating(5);
          setRecaptchaToken(null);
          setRecaptchaReset((n) => n + 1);
        } else {
          setProductName('');
          setWebsiteUrl('');
          setNotes('');
        }
      }
    } catch {
      setErrorMessage('Network error while submitting.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Mode Switcher */}
      <div className="flex items-center gap-gutter-sm border-b border-light-outline-variant" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'review'}
          onClick={() => {
            setMode('review');
            setResultMessage(null);
            setErrorMessage(null);
          }}
          className={`pb-3 px-1 border-b-2 font-label text-label-lg transition-colors ${
            mode === 'review'
              ? 'border-light-primary text-light-primary'
              : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          Write a user review
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'product'}
          onClick={() => {
            setMode('product');
            setResultMessage(null);
            setErrorMessage(null);
          }}
          className={`pb-3 px-1 border-b-2 font-label text-label-lg transition-colors ${
            mode === 'product'
              ? 'border-light-primary text-light-primary'
              : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          Submit a product for lab testing
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'claim'}
          onClick={() => {
            setMode('claim');
            setResultMessage(null);
            setErrorMessage(null);
          }}
          className={`pb-3 px-1 border-b-2 font-label text-label-lg transition-colors ${
            mode === 'claim'
              ? 'border-light-primary text-light-primary'
              : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          Claim a profile
        </button>
      </div>

      {mode === 'claim' ? (
        <ClaimProfileClient initialProductSlug={matchedInitial} products={catalog} />
      ) : (
        <>

      {resultMessage && (
        <div className="p-gutter-md rounded-md border border-light-secondary bg-light-secondary-container/30 text-light-on-secondary-container flex items-center justify-between gap-gutter-md">
          <span className="font-body text-body-md">{resultMessage}</span>
          {mode === 'review' && (
            <div className="flex items-center gap-3 shrink-0">
              <Link
                href={getReviewPublicUrl(catalog.find((r) => r.slug === productSlug) || { slug: productSlug })}
                className="font-label text-label-md text-light-primary hover:underline"
              >
                View {productSlug} review
              </Link>
              <Link
                href="/my-reviews"
                className="font-label text-label-md text-light-secondary hover:underline"
              >
                My Reviews
              </Link>
            </div>
          )}
        </div>
      )}

      {errorMessage && (
        <div className="p-gutter-md rounded-md border border-light-error bg-light-error-container text-light-on-error-container font-body text-body-sm">
          {errorMessage}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-gutter-md"
      >
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          className="hidden"
        />
        {mode === 'review' ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-1">
                <label htmlFor="sub-product" className="font-label text-label-md text-light-on-surface">
                  Profile
                </label>
                <select
                  id="sub-product"
                  value={productSlug}
                  onChange={(e) => setProductSlug(e.target.value)}
                  className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
                >
                  {catalog.map((r) => (
                    <option key={r.slug} value={r.slug}>
                      {r.name} ({r.subCategory})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  TrustRating (1–5 ★)
                </label>
                <div className="py-1">
                  <InteractiveStarPicker value={rating} onChange={setRating} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-1">
                <label htmlFor="sub-title" className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Review Title
                </label>
                <input
                  id="sub-title"
                  type="text"
                  maxLength={120}
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Headline summary of your experience"
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="sub-exp-date" className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Date of Experience
                </label>
                <input
                  id="sub-exp-date"
                  type="month"
                  value={experienceDate}
                  onChange={(e) => setExperienceDate(e.target.value)}
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-1">
                <label htmlFor="sub-author" className="font-label text-label-md text-light-on-surface">
                  Your Name
                </label>
                <input
                  id="sub-author"
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="e.g. Elena Vance"
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="sub-role" className="font-label text-label-md text-light-on-surface">
                  Role &amp; Usage Duration
                </label>
                <input
                  id="sub-role"
                  type="text"
                  value={authorRole}
                  onChange={(e) => setAuthorRole(e.target.value)}
                  placeholder="e.g. Staff Engineer · 18 months"
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-1">
                <label htmlFor="sub-pros" className="font-label text-label-md text-[#008A5C] dark:text-[#4AE3A8]">
                  What did you like? (Pros)
                </label>
                <input
                  id="sub-pros"
                  type="text"
                  maxLength={300}
                  value={pros}
                  onChange={(e) => setPros(e.target.value)}
                  placeholder="e.g. Fast keyboard workflow, clear pricing"
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="sub-cons" className="font-label text-label-md text-light-tertiary">
                  What could be improved? (Cons)
                </label>
                <input
                  id="sub-cons"
                  type="text"
                  maxLength={300}
                  value={cons}
                  onChange={(e) => setCons(e.target.value)}
                  placeholder="e.g. Mobile app lags, export options limited"
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-label text-label-md text-light-on-surface">
                Would you recommend this to others?
              </span>
              <div className="inline-flex rounded border border-light-outline-variant overflow-hidden">
                <button
                  type="button"
                  onClick={() => setRecommended(true)}
                  className={`px-3 py-1.5 font-label text-label-sm ${
                    recommended
                      ? 'bg-[#00B67A] text-white'
                      : 'bg-light-surface-container-lowest text-light-on-surface-variant'
                  }`}
                >
                  Yes, Recommend
                </button>
                <button
                  type="button"
                  onClick={() => setRecommended(false)}
                  className={`px-3 py-1.5 font-label text-label-sm ${
                    !recommended
                      ? 'bg-light-error text-light-on-error'
                      : 'bg-light-surface-container-lowest text-light-on-surface-variant'
                  }`}
                >
                  No
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="sub-comment" className="font-label text-label-md text-light-on-surface">
                  Production Verdict
                </label>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {comment.length}/2000
                </span>
              </div>
              <textarea
                id="sub-comment"
                required
                minLength={10}
                maxLength={2000}
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share measurable speed, pricing surprises, migration notes, or daily friction..."
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
              />
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-1">
                <label htmlFor="prod-name" className="font-label text-label-md text-light-on-surface">
                  Profile Name
                </label>
                <input
                  id="prod-name"
                  type="text"
                  required
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g. Raycast, PlanetScale"
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="prod-url" className="font-label text-label-md text-light-on-surface">
                  Canonical URL
                </label>
                <input
                  id="prod-url"
                  type="url"
                  required
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="prod-cat" className="font-label text-label-md text-light-on-surface">
                Primary Category
              </label>
              <select
                id="prod-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as typeof category)}
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="prod-notes" className="font-label text-label-md text-light-on-surface">
                What should Verdicta Lab benchmark?
              </label>
              <textarea
                id="prod-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Key workflows, latency claims, or competitor tools to test against..."
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
              />
            </div>
          </>
        )}

        {mode === 'review' && (
          <RecaptchaV2
            onVerify={(tok) => setRecaptchaToken(tok)}
            resetTrigger={recaptchaReset}
          />
        )}

        <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            No sponsored placements. All submissions follow our{' '}
            <Link href="/editorial-policy" className="text-light-primary hover:underline">
              Editorial Policy
            </Link>
            .
          </span>
          <button
            type="submit"
            disabled={submitting || (mode === 'review' && !recaptchaToken)}
            className="px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-60 font-label text-label-lg transition-colors"
          >
            {submitting
              ? 'Submitting...'
              : mode === 'review'
              ? 'Submit review'
              : 'Queue for lab review'}
          </button>
        </div>
      </form>
        </>
      )}
    </div>
  );
}
