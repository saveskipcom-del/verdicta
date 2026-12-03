'use client';

import { useState, useMemo } from 'react';
import type { ProductReview, UserReview } from '@/data/reviews';

interface ReviewDetailClientProps {
  review: ProductReview;
}

type ReviewSort = 'helpful' | 'highest' | 'recent';

export function ReviewDetailClient({ review }: ReviewDetailClientProps) {
  const [activeTab, setActiveTab] = useState<'specs' | 'community' | 'pricing'>('specs');
  const [communityReviews, setCommunityReviews] = useState<UserReview[]>(review.userReviews);
  const [reviewSort, setReviewSort] = useState<ReviewSort>('helpful');
  const [votedIds, setVotedIds] = useState<Record<string, boolean>>({});
  const [showForm, setShowForm] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const totalCount =
    review.userReviewCount + (communityReviews.length - review.userReviews.length);

  const sortedReviews = useMemo(() => {
    return [...communityReviews].sort((a, b) => {
      if (reviewSort === 'highest') return b.rating - a.rating;
      if (reviewSort === 'helpful') return (b.helpfulCount ?? 0) - (a.helpfulCount ?? 0);
      return 0; // already newest first from D1
    });
  }, [communityReviews, reviewSort]);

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
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'review',
          productSlug: review.slug,
          authorName: authorName.trim(),
          authorRole: authorRole.trim() || 'Verified User',
          rating: Number(rating),
          comment: comment.trim(),
          website_confirm: honeypot,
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
        return;
      }

      const newEntry: UserReview = data.review || {
        id: data.id || `user-${Date.now()}`,
        author: authorName.trim(),
        role: authorRole.trim() || 'Verified User',
        rating: Number(rating),
        date: 'Dec 3, 2026',
        verified: true,
        comment: comment.trim(),
        helpfulCount: 0,
      };
      setCommunityReviews((prev) => [newEntry, ...prev]);
      setAuthorName('');
      setAuthorRole('');
      setRating('5');
      setComment('');
      setShowForm(false);
      setSubmittedNotice(data.message || `Thank you — your review for ${review.name} has been saved.`);
      setActiveTab('community');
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

  return (
    <section aria-label="Detailed Evaluation" className="flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center gap-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'specs'}
          onClick={() => setActiveTab('specs')}
          className={`pb-3 border-b-2 transition-colors duration-state-change ${
            activeTab === 'specs'
              ? 'border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary'
              : 'border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          <span className="font-label text-label-lg">Lab Benchmarks &amp; Specs</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'community'}
          onClick={() => setActiveTab('community')}
          className={`pb-3 border-b-2 transition-colors duration-state-change ${
            activeTab === 'community'
              ? 'border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary'
              : 'border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          <span className="font-label text-label-lg">
            Verified User Reviews ({totalCount.toLocaleString()})
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'pricing'}
          onClick={() => setActiveTab('pricing')}
          className={`pb-3 border-b-2 transition-colors duration-state-change ${
            activeTab === 'pricing'
              ? 'border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary'
              : 'border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          <span className="font-label text-label-lg">Pricing Breakdown</span>
        </button>
      </div>

      {/* Tab 1: Lab Benchmarks with visual progress bars */}
      {activeTab === 'specs' && (
        <div className="flex flex-col gap-gutter-lg">
          <div className="w-full overflow-x-auto rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low dark:bg-dark-surface-container border-b border-light-outline-variant dark:border-dark-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="font-label text-label-md">Criterion</span>
                  </th>
                  <th scope="col" className="px-4 py-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="font-label text-label-md">Measured Result</span>
                  </th>
                  <th scope="col" className="px-4 py-3 text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                    <span className="font-label text-label-md">Score</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                {review.benchmarks.map((b) => (
                  <tr key={b.criterion}>
                    <td className="px-4 py-3">
                      <span className="font-body text-body-md">{b.criterion}</span>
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
        </div>
      )}

      {/* Tab 2: Verified User Reviews + Distribution + Helpful Votes */}
      {activeTab === 'community' && (
        <div className="flex flex-col gap-gutter-md">
          {/* Distribution Histogram */}
          <div className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Verified Practitioner Sample
              </span>
              <span className="font-headline text-headline-md text-light-secondary dark:text-dark-secondary tabular-nums">
                {review.userRating.toFixed(1)} ★ ({totalCount.toLocaleString()} reviews)
              </span>
            </div>
            <div className="flex-1 max-w-xs flex flex-col gap-1">
              {ratingHistogram.map((row) => (
                <div key={row.star} className="flex items-center gap-2">
                  <span className="font-mono text-mono-sm w-6 tabular-nums">{row.star}★</span>
                  <div className="flex-1 h-2 rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest overflow-hidden">
                    <div
                      className="h-full rounded-full bg-light-secondary dark:bg-dark-secondary"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <span className="font-mono text-mono-sm w-8 text-right tabular-nums text-light-on-surface-variant">
                    {row.pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <label htmlFor="rev-sort" className="font-label text-label-sm text-light-on-surface-variant">
                Sort:
              </label>
              <select
                id="rev-sort"
                value={reviewSort}
                onChange={(e) => setReviewSort(e.target.value as ReviewSort)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-2.5 py-1.5 text-body-sm focus:border-light-primary focus:outline-none"
              >
                <option value="helpful">Most Helpful</option>
                <option value="recent">Most Recent</option>
                <option value="highest">Highest Rating</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowForm((prev) => !prev)}
              className="inline-flex items-center gap-gutter-xs px-3.5 py-1.5 rounded border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary hover:bg-light-surface-container-low transition-colors font-label text-label-md"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                rate_review
              </span>
              {showForm ? 'Cancel' : `Review ${review.name}`}
            </button>
          </div>

          {submittedNotice && (
            <div className="p-gutter-md rounded border border-light-secondary bg-light-secondary-container/30 text-light-on-secondary-container font-body text-body-sm">
              {submittedNotice}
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
              <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Add your {review.name} verdict
              </h3>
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
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
                <div className="flex flex-col gap-1">
                  <label htmlFor="rev-name" className="font-label text-label-sm">
                    Your name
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
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="rev-role" className="font-label text-label-sm">
                    Role / Team size
                  </label>
                  <input
                    id="rev-role"
                    type="text"
                    maxLength={80}
                    value={authorRole}
                    onChange={(e) => setAuthorRole(e.target.value)}
                    placeholder="e.g. Staff Engineer"
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="rev-rating" className="font-label text-label-sm">
                    Rating (1–5 ★)
                  </label>
                  <select
                    id="rev-rating"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
                  >
                    <option value="5">5.0 ★ — Exceptional</option>
                    <option value="4.5">4.5 ★ — Very strong</option>
                    <option value="4">4.0 ★ — Solid</option>
                    <option value="3">3.0 ★ — Mixed</option>
                    <option value="2">2.0 ★ — Needs work</option>
                  </select>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="rev-comment" className="font-label text-label-sm">
                  Your experience (min 10 chars)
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
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-60 font-label text-label-md"
                >
                  {submitting ? 'Publishing...' : 'Publish review'}
                </button>
              </div>
            </form>
          )}

          {sortedReviews.map((ur) => {
            const voted = Boolean(votedIds[ur.id]);
            return (
              <div
                key={ur.id}
                className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-sm"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                      {ur.author} · {ur.role}
                    </span>
                    {ur.verified && (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                        Verified
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-mono-md text-light-secondary dark:text-dark-secondary tabular-nums shrink-0">
                    {ur.rating.toFixed(1)} ★
                  </span>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {ur.comment}
                </p>
                <div className="flex items-center justify-between pt-1">
                  <span className="font-mono text-mono-sm text-light-outline">{ur.date}</span>
                  <button
                    type="button"
                    disabled={voted}
                    onClick={() => handleHelpfulVote(ur.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-label-sm font-label transition-colors ${
                      voted
                        ? 'border-light-secondary text-light-secondary bg-light-secondary-container/20'
                        : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant hover:border-light-primary hover:text-light-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      thumb_up
                    </span>
                    <span>Helpful ({ur.helpfulCount ?? 0})</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 3: Pricing Breakdown */}
      {activeTab === 'pricing' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {review.pricingTiers.map((tier) => (
            <div
              key={tier.name}
              className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                  {tier.name}
                </span>
                <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums">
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
