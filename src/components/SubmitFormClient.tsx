'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CATEGORIES, PRODUCT_REVIEWS, getReviewPublicUrl, type CategorySlug, type ProductReview } from '@/data/reviews';
import type { PublicUser } from '@/lib/d1';
import { RecaptchaV2 } from '@/components/RecaptchaV2';
import { InteractiveStarPicker } from '@/components/TrustStars';
import { ClaimProfileClient } from '@/components/ClaimProfileClient';
import { PaginationBar } from '@/components/PaginationBar';
import { paginateItems } from '@/lib/pagination';
import { recordCategoryInterest, toggleCompareLocal } from '@/lib/engagement';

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
  const hasExplicitProduct = Boolean(
    initialProductSlug && catalog.some((p) => p.slug === initialProductSlug)
  );
  const matchedInitial = hasExplicitProduct
    ? initialProductSlug!
    : catalog[0]?.slug || 'linear';
  const [mode, setMode] = useState<'review' | 'product' | 'claim'>(initialMode);
  const [reviewStep, setReviewStep] = useState<'search' | 'write'>(
    hasExplicitProduct ? 'write' : 'search'
  );
  const [siteSearchQuery, setSiteSearchQuery] = useState('');
  const [siteSearchCategory, setSiteSearchCategory] = useState<CategorySlug | 'all'>('all');
  const [sitePickerPage, setSitePickerPage] = useState(1);
  const [authUser, setAuthUser] = useState<PublicUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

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
  const [recommended, setRecommended] = useState<boolean | null>(null);
  const [comment, setComment] = useState('');

  useEffect(() => {
    let active = true;
    function loadSession() {
      fetch('/api/reviews/my', { cache: 'no-store' })
        .then(
          (res) =>
            (res.ok ? res.json() : null) as Promise<{
              user?: PublicUser | null;
              profile?: { displayName?: string; roleTitle?: string } | null;
            } | null>
        )
        .then((data) => {
          if (!active) return;
          setAuthUser(data?.user || null);
          setAuthChecked(true);
          if (data?.user) {
            const safeRole =
              data.user.role !== 'admin' &&
              /^(verified\s+reviewer|verified\s+user)$/i.test(data.user.roleTitle || '')
                ? ''
                : data.user.roleTitle || '';
            setAuthorName((prev) => prev || data.user?.name || '');
            setAuthorRole((prev) => prev || safeRole);
          } else if (data?.profile?.displayName) {
            setAuthorName((prev) => prev || data.profile?.displayName || '');
            setAuthorRole((prev) => prev || data.profile?.roleTitle || '');
          }
        })
        .catch(() => {
          if (active) setAuthChecked(true);
        });
    }
    loadSession();
    window.addEventListener('verdicta-auth-changed', loadSession);
    return () => {
      active = false;
      window.removeEventListener('verdicta-auth-changed', loadSession);
    };
  }, []);

  const selectedProfile = useMemo(
    () => catalog.find((p) => p.slug === productSlug) || catalog[0],
    [catalog, productSlug]
  );

  const nextSuggestedProfiles = useMemo(() => {
    if (!selectedProfile) return [];
    const sameCat = catalog
      .filter((p) => p.slug !== selectedProfile.slug && p.category === selectedProfile.category)
      .sort((a, b) => b.editorialScore - a.editorialScore);
    if (sameCat.length >= 3) return sameCat.slice(0, 3);
    const others = catalog
      .filter((p) => p.slug !== selectedProfile.slug && p.category !== selectedProfile.category)
      .sort((a, b) => b.editorialScore - a.editorialScore);
    return [...sameCat, ...others].slice(0, 3);
  }, [catalog, selectedProfile]);

  const matchingSites = useMemo(() => {
    const q = siteSearchQuery.trim().toLowerCase();
    return catalog.filter((item) => {
      if (siteSearchCategory !== 'all' && item.category !== siteSearchCategory) {
        return false;
      }
      if (!q) return true;
      return `${item.name} ${item.websiteDomain} ${item.subCategory} ${item.categoryLabel} ${item.slug}`
        .toLowerCase()
        .includes(q);
    });
  }, [catalog, siteSearchQuery, siteSearchCategory]);

  const sitePickerPagination = useMemo(
    () => paginateItems(matchingSites, sitePickerPage, 9),
    [matchingSites, sitePickerPage]
  );

  // Product state
  const [productName, setProductName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]?.slug || 'electronics-technology');
  const [notes, setNotes] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  const [recaptchaReset, setRecaptchaReset] = useState(0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === 'review' && !recaptchaToken) {
      setErrorMessage('Please complete the verification checkbox before submitting.');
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
              authorRole: authorRole.trim() || 'Community Member',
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
          if (selectedProfile) {
            recordCategoryInterest(selectedProfile.category, 3);
          }
          setReviewTitle('');
          setPros('');
          setCons('');
          setRecommended(null);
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
          Submit a profile for lab testing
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
        <ClaimProfileClient
          initialProductSlug={hasExplicitProduct ? initialProductSlug : undefined}
          products={catalog}
        />
      ) : mode === 'review' && reviewStep === 'search' ? (
        <div className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-card flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-col gap-0.5">
              <span className="font-mono text-mono-sm text-light-primary uppercase">
                Step 1 of 2 · Find Site or Tool
              </span>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Which website or software are you reviewing?
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setMode('product')}
              className="font-label text-label-sm text-light-primary hover:underline"
            >
              Site missing? Submit new site →
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-gutter-sm">
            <div className="relative flex-1">
              <span
                className="material-symbols-outlined text-[20px] text-light-outline absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={siteSearchQuery}
                onChange={(e) => {
                  setSiteSearchQuery(e.target.value);
                  setSitePickerPage(1);
                }}
                placeholder="Search by brand name, domain (e.g. linear.app), or category..."
                aria-label="Search site to review"
                className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low pl-10 pr-4 py-2.5 text-body-md focus:border-light-primary focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => {
                  setSiteSearchCategory('all');
                  setSitePickerPage(1);
                }}
                className={`px-3 py-1.5 rounded-full border font-label text-label-sm shrink-0 ${
                  siteSearchCategory === 'all'
                    ? 'bg-light-primary text-light-on-primary border-light-primary'
                    : 'border-light-outline-variant text-light-on-surface-variant'
                }`}
              >
                All
              </button>
              {CATEGORIES.filter((c) => catalog.some((item) => item.category === c.slug)).map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => {
                    setSiteSearchCategory(c.slug);
                    setSitePickerPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-full border font-label text-label-sm shrink-0 ${
                    siteSearchCategory === c.slug
                      ? 'bg-light-primary text-light-on-primary border-light-primary'
                      : 'border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  {c.shortName}
                </button>
              ))}
            </div>
          </div>

          {matchingSites.length === 0 ? (
            <div className="p-gutter-lg rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-low/60 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
              <div>
                <p className="font-headline text-headline-sm">No matching site found for &ldquo;{siteSearchQuery}&rdquo;</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Add it to our index first so Verdicta Lab can verify and create its wildcard review page.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProductName(siteSearchQuery);
                  setMode('product');
                }}
                className="px-4 py-2 rounded-lg bg-light-primary text-light-on-primary font-label text-label-md shrink-0"
              >
                Add &ldquo;{siteSearchQuery || 'site'}&rdquo; →
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-sm">
                {sitePickerPagination.items.map((item) => (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => {
                      setProductSlug(item.slug);
                      setReviewStep('write');
                      setResultMessage(null);
                      setErrorMessage(null);
                    }}
                    className="text-left p-4 rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary hover:shadow-card transition-all flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-surface-variant text-light-primary font-headline font-bold shrink-0">
                        {item.name.slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="font-label text-label-lg text-light-on-surface group-hover:text-light-primary truncate">
                          {item.name}
                        </div>
                        <div className="font-mono text-[11px] text-light-on-surface-variant truncate">
                          {item.websiteDomain} · {item.categoryLabel}
                        </div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono text-[11px] font-semibold shrink-0">
                      {item.userReviewCount > 0 ? `${item.userRating.toFixed(1)} ★` : 'First Verdict'}
                    </span>
                  </button>
                ))}
              </div>
              <PaginationBar
                page={sitePickerPagination.page}
                totalPages={sitePickerPagination.totalPages}
                totalItems={sitePickerPagination.totalItems}
                startIndex={sitePickerPagination.startIndex}
                endIndex={sitePickerPagination.endIndex}
                itemLabel="sites"
                onPageChange={(next) => setSitePickerPage(next)}
                compact
              />
            </>
          )}
        </div>
      ) : (
        <>
          {mode === 'review' && selectedProfile && (
            <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-light-primary text-white font-headline font-bold shrink-0">
                  {selectedProfile.name.slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <span className="font-mono text-[11px] text-light-primary uppercase block">
                    Step 2 of 2 · Writing Review For
                  </span>
                  <div className="font-headline text-headline-sm text-light-on-surface">
                    {selectedProfile.name}{' '}
                    <span className="font-mono text-mono-sm text-light-on-surface-variant">
                      ({selectedProfile.websiteDomain})
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReviewStep('search')}
                className="px-3.5 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary font-label text-label-sm"
              >
                ← Change site
              </button>
            </div>
          )}

          {mode === 'review' && !authChecked && (
            <div className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-sm text-light-on-surface-variant">
              Checking your account session...
            </div>
          )}

          {mode === 'review' && authChecked && !authUser && (
            <div className="p-gutter-lg rounded-md border border-light-primary/35 bg-light-surface-container-lowest shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Sign in required to publish your {selectedProfile?.name} review
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant max-w-prose">
                  Every Verdicta community review is tied to an authenticated account so readers can trust real reviewers and you can edit or delete your review anytime.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  href={`/auth?mode=signin&redirect=${encodeURIComponent(`/submit?mode=review&profile=${productSlug}`)}`}
                  className="px-4 py-2 rounded-lg border border-light-outline-variant hover:border-light-primary font-label text-label-md"
                >
                  Sign In
                </Link>
                <Link
                  href={`/auth?mode=signup&redirect=${encodeURIComponent(`/submit?mode=review&profile=${productSlug}`)}`}
                  className="px-4 py-2 rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md"
                >
                  Create Free Account
                </Link>
              </div>
            </div>
          )}

      {resultMessage && (
        <div className="p-gutter-md rounded-md border border-[#00B67A]/40 bg-light-secondary-container/30 text-light-on-secondary-container flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <span className="font-body text-body-md font-medium">{resultMessage}</span>
            {mode === 'review' && (
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href={getReviewPublicUrl(catalog.find((r) => r.slug === productSlug) || { slug: productSlug })}
                  className="font-label text-label-md text-light-primary hover:underline"
                >
                  View {selectedProfile?.name || productSlug} review →
                </Link>
                <Link
                  href="/my-reviews"
                  className="font-label text-label-md text-[#047857] hover:underline"
                >
                  Reviewer Impact &amp; Tier
                </Link>
              </div>
            )}
          </div>
          {mode === 'review' && selectedProfile && nextSuggestedProfiles.length > 0 && (
            <div className="flex flex-col gap-2 pt-2 border-t border-[#00B67A]/20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Keep your streak going — review another {selectedProfile.categoryLabel} tool:
                </span>
                <button
                  type="button"
                  onClick={() => toggleCompareLocal(selectedProfile.slug)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary hover:text-light-primary font-label text-label-sm transition-colors"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    compare_arrows
                  </span>
                  Compare {selectedProfile.name}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {nextSuggestedProfiles.map((nextItem) => (
                  <button
                    key={nextItem.slug}
                    type="button"
                    onClick={() => {
                      setProductSlug(nextItem.slug);
                      setReviewStep('write');
                      setResultMessage(null);
                      setErrorMessage(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary hover:text-light-primary font-label text-label-sm text-light-on-surface transition-colors"
                  >
                    <span>Review {nextItem.name}</span>
                    <span className="font-mono text-[11px] text-light-on-surface-variant">
                      ({nextItem.editorialScore.toFixed(1)})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {errorMessage && (
        <div className="p-gutter-md rounded-md border border-light-error bg-light-error-container text-light-on-error-container font-body text-body-sm">
          {errorMessage}
        </div>
      )}

      {(mode === 'product' || (mode === 'review' && authChecked && Boolean(authUser))) && (
      <form
        onSubmit={handleSubmit}
        className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-card flex flex-col gap-gutter-md"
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
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-1">
                <label className="font-label text-label-md text-light-on-surface">
                  TrustRating (1–5 ★)
                </label>
                <div className="py-1">
                  <InteractiveStarPicker value={rating} onChange={setRating} />
                </div>
              </div>
              {authUser && (
                <div className="px-3 py-1.5 rounded-full bg-light-surface-container-low font-body text-body-sm text-light-on-surface-variant">
                  Posting as <strong>{authUser.name}</strong> ({authUser.email})
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-1">
                <label htmlFor="sub-title" className="font-label text-label-md text-light-on-surface">
                  Review Title
                </label>
                <input
                  id="sub-title"
                  type="text"
                  maxLength={120}
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Headline summary of your experience"
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="sub-exp-date" className="font-label text-label-md text-light-on-surface">
                  Date of Experience
                </label>
                <input
                  id="sub-exp-date"
                  type="month"
                  value={experienceDate}
                  onChange={(e) => setExperienceDate(e.target.value)}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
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
                <label htmlFor="sub-pros" className="font-label text-label-md text-[#008A5C]">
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
                Would you recommend this to others? <span className="text-light-outline text-label-sm">(optional)</span>
              </span>
              <div className="inline-flex rounded border border-light-outline-variant overflow-hidden">
                <button
                  type="button"
                  aria-pressed={recommended === true}
                  onClick={() => setRecommended((prev) => (prev === true ? null : true))}
                  className={`px-3 py-1.5 font-label text-label-sm ${
                    recommended === true
                      ? 'bg-[#00B67A] text-white'
                      : 'bg-light-surface-container-lowest text-light-on-surface-variant'
                  }`}
                >
                  Yes, Recommend
                </button>
                <button
                  type="button"
                  aria-pressed={recommended === false}
                  onClick={() => setRecommended((prev) => (prev === false ? null : false))}
                  className={`px-3 py-1.5 font-label text-label-sm ${
                    recommended === false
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
      )}
        </>
      )}
    </div>
  );
}
