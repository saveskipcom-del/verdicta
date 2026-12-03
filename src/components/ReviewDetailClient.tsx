'use client';

import { useState, useMemo } from 'react';
import { SITE_URL, getReviewPublicUrl, type ProductReview, type UserReview } from '@/data/reviews';
import { RecaptchaV2 } from '@/components/RecaptchaV2';
import { InteractiveStarPicker, TrustStars } from '@/components/TrustStars';

interface ReviewClientProps {
  review: ProductReview;
}

type ReviewSort = 'helpful' | 'highest' | 'lowest' | 'recent';

const FLAG_REASONS = [
  'Spam or fake review',
  'Not a genuine customer experience',
  'Harmful or abusive content',
  'Contains personal information',
  'Promotional link or conflict of interest',
] as const;

/**
 * Tabbed technical benchmarks and pricing breakdown rendered inside the review body.
 */
export function ReviewEvaluationTabs({ review }: ReviewClientProps) {
  const [activeTab, setActiveTab] = useState<'specs' | 'pricing'>('specs');

  return (
    <section aria-label="Lab Benchmarks and Pricing" className="flex flex-col gap-gutter-md">
      <div
        className="flex flex-wrap items-center gap-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant"
        role="tablist"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'specs'}
          onClick={() => setActiveTab('specs')}
          className={`pb-3 border-b-2 transition-colors duration-state-change ${
            activeTab === 'specs'
              ? 'border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary'
              : 'border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
          }`}
        >
          <span className="font-label text-label-lg">Lab Benchmarks &amp; Specs</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'pricing'}
          onClick={() => setActiveTab('pricing')}
          className={`pb-3 border-b-2 transition-colors duration-state-change ${
            activeTab === 'pricing'
              ? 'border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary'
              : 'border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
          }`}
        >
          <span className="font-label text-label-lg">
            Pricing Breakdown ({review.pricingTiers.length})
          </span>
        </button>
      </div>

      {activeTab === 'specs' && (
        <div className="w-full overflow-x-auto rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
              <tr>
                <th
                  scope="col"
                  className="px-4 py-3 text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  <span className="font-label text-label-md">Criterion</span>
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  <span className="font-label text-label-md">Measured Result</span>
                </th>
                <th
                  scope="col"
                  className="px-4 py-3 text-light-on-surface-variant dark:text-dark-on-surface-variant text-right"
                >
                  <span className="font-label text-label-md">Score</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {review.benchmarks.map((b) => (
                <tr key={b.criterion}>
                  <td className="px-4 py-3">
                    <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                      {b.criterion}
                    </span>
                    <div className="mt-1.5 h-1.5 w-full max-w-[200px] rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden">
                      <div
                        className="h-full rounded-full bg-light-primary dark:bg-dark-primary"
                        style={{ width: `${Math.min(100, Math.round(b.score * 10))}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="font-mono text-mono-md tabular-nums">{b.measuredResult}</span>
                  </td>
                  <td className="px-4 py-3 text-right text-light-secondary dark:text-dark-secondary">
                    <span className="font-mono text-mono-md tabular-nums">
                      {b.score.toFixed(1)} / 10
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'pricing' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {review.pricingTiers.map((tier) => (
            <div
              key={tier.name}
              className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  {tier.name}
                </span>
                <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                  {tier.price}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {tier.notes}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/**
 * TrustBox-style embed widget preview & copy code modal trigger for profile owners.
 */
export function TrustBadgeEmbedButton({ review }: ReviewClientProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const profileUrl = getReviewPublicUrl(review);
  const widgetImgUrl = `${SITE_URL}/api/widget/${review.slug}`;
  const embedHtml = `<a href="${profileUrl}" target="_blank" rel="noopener"><img src="${widgetImgUrl}" alt="${review.name} TrustScore on Verdicta" width="320" height="96" /></a>`;

  async function copySnippet() {
    try {
      await navigator.clipboard.writeText(embedHtml);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full inline-flex items-center justify-center gap-gutter-sm px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:border-light-primary hover:text-light-primary transition-colors font-label text-label-md"
      >
        <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
          code
        </span>
        <span>{open ? 'Hide TrustBadge Embed' : 'Embed TrustBadge Widget'}</span>
      </button>

      {open && (
        <div className="p-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-2">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Live TrustScore Badge Preview
          </span>
          <img
            src={`/api/widget/${review.slug}`}
            alt={`${review.name} TrustBadge preview`}
            width={320}
            height={96}
            className="w-full h-auto rounded border border-light-outline-variant dark:border-dark-outline-variant"
          />
          <textarea
            readOnly
            rows={3}
            value={embedHtml}
            aria-label="Embeddable TrustBadge HTML snippet"
            className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-2 font-mono text-[11px] text-light-on-surface dark:text-dark-on-surface"
          />
          <button
            type="button"
            onClick={copySnippet}
            className="px-3 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm"
          >
            {copied ? 'Copied HTML Snippet!' : 'Copy HTML Embed Code'}
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Full Trustpilot-grade verified user reviews section placed directly after the FAQs section.
 */
export function UserReviewsSection({ review }: ReviewClientProps) {
  const [communityReviews, setCommunityReviews] = useState<UserReview[]>(review.userReviews);
  const [addedDeltaRating, setAddedDeltaRating] = useState<number[]>([]);
  const [reviewSort, setReviewSort] = useState<ReviewSort>('helpful');
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [keywordFilter, setKeywordFilter] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [votedIds, setVotedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Flagging state
  const [flaggingId, setFlaggingId] = useState<string | null>(null);
  const [flagReason, setFlagReason] = useState<string>(FLAG_REASONS[0]);
  const [flagDetails, setFlagDetails] = useState('');
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [flagMessage, setFlagMessage] = useState<string | null>(null);

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [reviewTitle, setReviewTitle] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [rating, setRating] = useState(5);
  const [experienceDate, setExperienceDate] = useState(() =>
    new Date().toISOString().slice(0, 7)
  );
  const [comment, setComment] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  const [recaptchaReset, setRecaptchaReset] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const totalCount = review.userReviewCount + addedDeltaRating.length;

  const displayRating = useMemo(() => {
    if (addedDeltaRating.length === 0) return review.userRating;
    const baseSum = review.userRating * review.userReviewCount;
    const extraSum = addedDeltaRating.reduce((a, b) => a + b, 0);
    return totalCount > 0 ? (baseSum + extraSum) / totalCount : review.userRating;
  }, [review.userRating, review.userReviewCount, addedDeltaRating, totalCount]);

  const sortedReviews = useMemo(() => {
    const q = keywordFilter.trim().toLowerCase();
    const base = communityReviews.filter((r) => {
      if (verifiedOnly && !r.verified) return false;
      if (starFilter !== null && Math.round(r.rating) !== starFilter) return false;
      if (q) {
        const hay = `${r.title || ''} ${r.comment} ${r.author} ${r.role} ${r.replyText || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...base].sort((a, b) => {
      if (reviewSort === 'highest') return b.rating - a.rating;
      if (reviewSort === 'lowest') return a.rating - b.rating;
      if (reviewSort === 'helpful') return (b.helpfulCount ?? 0) - (a.helpfulCount ?? 0);
      return 0; // already newest first from D1
    });
  }, [communityReviews, reviewSort, verifiedOnly, starFilter, keywordFilter]);

  const ratingHistogram = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of communityReviews) {
      const bucket = Math.min(5, Math.max(1, Math.round(r.rating)));
      counts[bucket] += 1;
    }
    const max = Math.max(1, communityReviews.length);
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star],
      pct: Math.round((counts[star] / max) * 100),
    }));
  }, [communityReviews]);

  async function handleAddReview(e: React.FormEvent) {
    e.preventDefault();
    if (!authorName.trim() || !comment.trim() || submitting) return;
    if (!recaptchaToken) {
      setSubmitError('Please check "I\'m not a robot" (Google reCAPTCHA) before publishing.');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'review',
          productSlug: review.slug,
          title: reviewTitle.trim() || undefined,
          authorName: authorName.trim(),
          authorRole: authorRole.trim() || 'Verified User',
          rating,
          experienceDate,
          comment: comment.trim(),
          website_confirm: honeypot,
          recaptchaToken,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        id?: string;
        message?: string;
        review?: UserReview;
      };
      if (!res.ok) {
        setSubmitError(data.error || 'Could not save review.');
        setRecaptchaReset((n) => n + 1);
        return;
      }

      const newEntry: UserReview = data.review || {
        id: data.id || `user-${Date.now()}`,
        title: reviewTitle.trim() || undefined,
        author: authorName.trim(),
        role: authorRole.trim() || 'Verified User',
        rating,
        date: 'Dec 3, 2026',
        experienceDate,
        verified: true,
        comment: comment.trim(),
        helpfulCount: 0,
      };
      setCommunityReviews((prev) => [newEntry, ...prev]);
      setAddedDeltaRating((prev) => [...prev, newEntry.rating]);
      setReviewTitle('');
      setAuthorName('');
      setAuthorRole('');
      setRating(5);
      setComment('');
      setRecaptchaToken(null);
      setRecaptchaReset((n) => n + 1);
      setShowForm(false);
      setStarFilter(null);
      setSubmittedNotice(
        data.message || `Thank you — your review for ${review.name} has been published.`
      );
    } catch {
      setSubmitError('Network error while saving review.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleHelpfulVote(reviewId: string) {
    if (votedIds[reviewId]) return;
    setVotedIds((prev) => ({ ...prev, [reviewId]: true }));

    try {
      const res = await fetch('/api/reviews/helpful', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewId }),
      });
      const data = (await res.json()) as { helpfulCount?: number };
      if (res.ok && typeof data.helpfulCount === 'number') {
        setCommunityReviews((prev) =>
          prev.map((r) => (r.id === reviewId ? { ...r, helpfulCount: data.helpfulCount } : r))
        );
      }
    } catch {
      setVotedIds((prev) => ({ ...prev, [reviewId]: false }));
    }
  }

  async function handleFlagSubmit(e: React.FormEvent, reviewId: string) {
    e.preventDefault();
    try {
      const res = await fetch('/api/reviews/flag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewId,
          reason: flagReason,
          details: flagDetails.trim() || undefined,
        }),
      });
      const json = (await res.json()) as { error?: string; alreadyFlagged?: boolean };
      if (res.ok) {
        setFlaggedIds((prev) => ({ ...prev, [reviewId]: true }));
        setFlaggingId(null);
        setFlagDetails('');
        setFlagMessage(
          json.alreadyFlagged
            ? 'You already flagged this review — it is in our moderation queue.'
            : 'Thank you. This review has been flagged for editorial moderation.'
        );
        setTimeout(() => setFlagMessage(null), 5000);
      } else {
        setFlagMessage(json.error || 'Could not report review.');
      }
    } catch {
      setFlagMessage('Network error while flagging review.');
    }
  }

  async function copyReviewPermalink(reviewId: string) {
    const shareUrl = `${getReviewPublicUrl(review)}#${reviewId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(reviewId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard error
    }
  }

  return (
    <section
      id="user-reviews"
      aria-labelledby="user-reviews-heading"
      className="flex flex-col gap-gutter-md pt-gutter-lg border-t border-light-outline-variant dark:border-dark-outline-variant scroll-mt-24"
    >
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-col gap-1">
          <h2
            id="user-reviews-heading"
            className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface"
          >
            {review.name} User Reviews &amp; Community Feedback
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Verified practitioner experiences, ratings distribution, and official profile replies.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex items-center gap-gutter-xs px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors font-label text-label-md shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            rate_review
          </span>
          {showForm ? 'Close form' : `Write a ${review.name} review`}
        </button>
      </div>

      {/* TrustScore Summary + Interactive Star Filter Bars */}
      <div className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-2">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Verdicta TrustScore
          </span>
          <TrustStars rating={displayRating} size="lg" showLabel showScore />
          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            Based on {totalCount.toLocaleString()} {totalCount === 1 ? 'review' : 'reviews'} · Click any star bar to filter
          </span>
        </div>
        <div className="flex-1 max-w-xs flex flex-col gap-1">
          {ratingHistogram.map((row) => {
            const isSelected = starFilter === row.star;
            return (
              <button
                key={row.star}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setStarFilter(isSelected ? null : row.star)}
                className={`flex items-center gap-2 rounded px-1.5 py-0.5 text-left transition-colors ${
                  isSelected
                    ? 'bg-light-primary/10 ring-1 ring-light-primary'
                    : 'hover:bg-light-surface-container-highest/50 dark:hover:bg-dark-surface-container-highest/50'
                }`}
              >
                <span className="font-mono text-mono-sm w-7 tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {row.star}★
                </span>
                <div className="flex-1 h-2.5 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${row.pct}%`,
                      backgroundColor: '#00B67A',
                    }}
                  />
                </div>
                <span className="font-mono text-mono-sm w-9 text-right tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {row.pct}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {submittedNotice && (
        <div className="p-gutter-md rounded border border-light-secondary bg-light-secondary-container/30 text-light-on-secondary-container font-body text-body-sm">
          {submittedNotice}
        </div>
      )}

      {flagMessage && (
        <div className="p-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface dark:text-dark-on-surface font-body text-body-sm">
          {flagMessage}
        </div>
      )}

      {submitError && (
        <div className="p-gutter-md rounded border border-light-error bg-light-error-container text-light-on-error-container font-body text-body-sm">
          {submitError}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleAddReview}
          className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-md"
        >
          <div className="flex flex-col gap-1">
            <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Rate your recent {review.name} experience
            </h3>
            <InteractiveStarPicker value={rating} onChange={setRating} />
          </div>

          {/* Anti-bot honeypot field */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="rev-title"
                className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
              >
                Title of your review
              </label>
              <input
                id="rev-title"
                type="text"
                maxLength={120}
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder={`Summarize your experience with ${review.name}`}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-2 text-body-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="rev-exp-date"
                className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
              >
                Date of experience
              </label>
              <input
                id="rev-exp-date"
                type="month"
                value={experienceDate}
                onChange={(e) => setExperienceDate(e.target.value)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-2 text-body-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="rev-name"
                className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
              >
                Your name *
              </label>
              <input
                id="rev-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g. Jordan Lee"
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-2 text-body-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="rev-role"
                className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
              >
                Role / Team size
              </label>
              <input
                id="rev-role"
                type="text"
                maxLength={80}
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
                placeholder="e.g. Staff Engineer"
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-2 text-body-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="rev-comment"
              className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
            >
              Tell us about your experience (min 10 chars) *
            </label>
            <textarea
              id="rev-comment"
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={`What worked well or frustrated your team with ${review.name}?`}
              className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-2 text-body-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md pt-1">
            <RecaptchaV2
              onVerify={(tok) => setRecaptchaToken(tok)}
              resetTrigger={recaptchaReset}
            />
            <div className="flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !recaptchaToken}
                className="px-4 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container disabled:opacity-60 font-label text-label-md"
              >
                {submitting ? 'Publishing...' : 'Publish review'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search + Sort + Verified Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <input
            type="search"
            value={keywordFilter}
            onChange={(e) => setKeywordFilter(e.target.value)}
            placeholder={`Search ${review.name} reviews...`}
            aria-label={`Search ${review.name} reviews`}
            className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-1.5 text-body-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
          />

          <div className="flex items-center gap-1.5">
            <label
              htmlFor="rev-sort"
              className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              Sort:
            </label>
            <select
              id="rev-sort"
              value={reviewSort}
              onChange={(e) => setReviewSort(e.target.value as ReviewSort)}
              className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-2.5 py-1.5 text-body-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
            >
              <option value="helpful">Most Helpful</option>
              <option value="recent">Most Recent</option>
              <option value="highest">Highest Rating</option>
              <option value="lowest">Lowest Rating</option>
            </select>
          </div>

          {starFilter !== null && (
            <button
              type="button"
              onClick={() => setStarFilter(null)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-primary/10 text-light-primary font-label text-label-sm"
            >
              <span>{starFilter}★ filter active</span>
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                close
              </span>
            </button>
          )}
        </div>

        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => setVerifiedOnly(e.target.checked)}
            className="w-4 h-4 accent-light-primary"
          />
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Verified only
          </span>
        </label>
      </div>

      {sortedReviews.length === 0 ? (
        <div className="p-gutter-lg rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-1">
            <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              {starFilter !== null || keywordFilter.trim()
                ? 'No reviews match your current filter'
                : `No written community reviews yet for ${review.name}`}
            </span>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {starFilter !== null || keywordFilter.trim()
                ? 'Clear active filters to inspect all practitioner feedback.'
                : `Used ${review.name} in production? Share the first verified practitioner review.`}
            </p>
          </div>
          {starFilter !== null || keywordFilter.trim() ? (
            <button
              type="button"
              onClick={() => {
                setStarFilter(null);
                setKeywordFilter('');
              }}
              className="px-4 py-2 rounded border border-light-primary text-light-primary font-label text-label-md shrink-0"
            >
              Reset filters
            </button>
          ) : (
            !showForm && (
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="px-4 py-2 rounded border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary font-label text-label-md hover:bg-light-surface-container-low shrink-0"
              >
                Be the first to review
              </button>
            )
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-md">
          {sortedReviews.map((ur) => {
            const voted = Boolean(votedIds[ur.id]);
            const flagged = Boolean(flaggedIds[ur.id]);
            return (
              <article
                key={ur.id}
                id={ur.id}
                className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-sm scroll-mt-24"
              >
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    <TrustStars rating={ur.rating} size="sm" />
                    <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface ml-1">
                      {ur.author}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      · {ur.role}
                    </span>
                    {ur.verified && (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                          verified
                        </span>
                        Verified
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-mono-sm text-light-outline dark:text-dark-outline shrink-0">
                    {ur.date}
                  </span>
                </div>

                {ur.title && (
                  <h4 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                    {ur.title}
                  </h4>
                )}

                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {ur.comment}
                </p>

                {ur.experienceDate && (
                  <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <strong>Date of experience:</strong> {ur.experienceDate}
                  </span>
                )}

                {/* Official Reply from Profile / Editorial Team */}
                {ur.replyText && (
                  <div className="mt-1 p-gutter-md rounded border-l-4 border-light-primary bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-label text-label-md text-light-primary dark:text-dark-primary">
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          reply
                        </span>
                        Reply from {ur.replyAuthor || `${review.name} Team`}
                      </span>
                      {ur.replyDate && (
                        <span className="font-mono text-mono-sm text-light-outline dark:text-dark-outline">
                          {ur.replyDate}
                        </span>
                      )}
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                      {ur.replyText}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={voted}
                      onClick={() => handleHelpfulVote(ur.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-label-sm font-label transition-colors ${
                        voted
                          ? 'border-light-secondary text-light-secondary bg-light-secondary-container/20'
                          : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary hover:text-light-primary'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        thumb_up
                      </span>
                      <span>Helpful ({ur.helpfulCount ?? 0})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => copyReviewPermalink(ur.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary hover:text-light-primary font-label text-label-sm transition-colors"
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        share
                      </span>
                      <span>{copiedId === ur.id ? 'Copied!' : 'Share'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={flagged}
                    onClick={() => setFlaggingId(flaggingId === ur.id ? null : ur.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error font-label text-label-sm disabled:opacity-50 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      flag
                    </span>
                    <span>{flagged ? 'Reported' : 'Report'}</span>
                  </button>
                </div>

                {flaggingId === ur.id && !flagged && (
                  <form
                    onSubmit={(e) => handleFlagSubmit(e, ur.id)}
                    className="mt-1 p-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-2"
                  >
                    <label className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                      Why are you reporting this review?
                    </label>
                    <select
                      value={flagReason}
                      onChange={(e) => setFlagReason(e.target.value)}
                      className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-2.5 py-1.5 text-body-sm"
                    >
                      {FLAG_REASONS.map((reason) => (
                        <option key={reason} value={reason}>
                          {reason}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      maxLength={300}
                      value={flagDetails}
                      onChange={(e) => setFlagDetails(e.target.value)}
                      placeholder="Optional context for moderators..."
                      className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-2.5 py-1.5 text-body-sm"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setFlaggingId(null)}
                        className="px-3 py-1 rounded border border-light-outline-variant font-label text-label-sm"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-3 py-1 rounded bg-light-error text-light-on-error font-label text-label-sm"
                      >
                        Submit report
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
