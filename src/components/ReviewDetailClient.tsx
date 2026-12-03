'use client';

import { useState } from 'react';
import type { ProductReview, UserReview } from '@/data/reviews';

interface ReviewDetailClientProps {
  review: ProductReview;
}

export function ReviewDetailClient({ review }: ReviewDetailClientProps) {
  const [activeTab, setActiveTab] = useState<'specs' | 'community' | 'pricing'>('specs');
  const [communityReviews, setCommunityReviews] = useState<UserReview[]>(review.userReviews);
  const [showForm, setShowForm] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const totalCount =
    review.userReviewCount + (communityReviews.length - review.userReviews.length);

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

  return (
    <section aria-label="Detailed Evaluation" className="flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center gap-gutter-md border-b border-light-outline-variant" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'specs'}
          onClick={() => setActiveTab('specs')}
          className={`pb-3 border-b-2 transition-colors duration-state-change ${
            activeTab === 'specs'
              ? 'border-light-primary text-light-primary'
              : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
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
              ? 'border-light-primary text-light-primary'
              : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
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
              ? 'border-light-primary text-light-primary'
              : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          <span className="font-label text-label-lg">Pricing Breakdown</span>
        </button>
      </div>

      {/* Tab 1: Lab Benchmarks */}
      {activeTab === 'specs' && (
        <div className="flex flex-col gap-gutter-lg">
          <div className="w-full overflow-x-auto rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th scope="col" className="px-4 py-3 text-light-on-surface-variant">
                    <span className="font-label text-label-md">Criterion</span>
                  </th>
                  <th scope="col" className="px-4 py-3 text-light-on-surface-variant">
                    <span className="font-label text-label-md">Measured Result</span>
                  </th>
                  <th scope="col" className="px-4 py-3 text-light-on-surface-variant text-right">
                    <span className="font-label text-label-md">Score</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {review.benchmarks.map((b) => (
                  <tr key={b.criterion}>
                    <td className="px-4 py-3">
                      <span className="font-body text-body-md">{b.criterion}</span>
                    </td>
                    <td className="px-4 py-3 text-light-on-surface-variant">
                      <span className="font-mono text-mono-md tabular-nums">{b.measuredResult}</span>
                    </td>
                    <td className="px-4 py-3 text-right text-light-secondary">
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

      {/* Tab 2: Verified User Reviews */}
      {activeTab === 'community' && (
        <div className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Showing verified practitioner reports for {review.name}.
            </p>
            <button
              type="button"
              onClick={() => setShowForm((prev) => !prev)}
              className="inline-flex items-center gap-gutter-xs px-3.5 py-1.5 rounded border border-light-primary text-light-primary hover:bg-light-surface-container-low transition-colors font-label text-label-md"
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
              className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-col gap-gutter-md"
            >
              <h3 className="font-headline text-headline-sm text-light-on-surface">
                Add your {review.name} verdict
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
                <div className="flex flex-col gap-1">
                  <label htmlFor="rev-name" className="font-label text-label-sm text-light-on-surface">
                    Your name
                  </label>
                  <input
                    id="rev-name"
                    type="text"
                    required
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="e.g. Jordan Lee"
                    className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="rev-role" className="font-label text-label-sm text-light-on-surface">
                    Role / Team size
                  </label>
                  <input
                    id="rev-role"
                    type="text"
                    value={authorRole}
                    onChange={(e) => setAuthorRole(e.target.value)}
                    placeholder="e.g. Staff Engineer"
                    className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="rev-rating" className="font-label text-label-sm text-light-on-surface">
                    Rating (1–5 ★)
                  </label>
                  <select
                    id="rev-rating"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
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
                <label htmlFor="rev-comment" className="font-label text-label-sm text-light-on-surface">
                  Your experience
                </label>
                <textarea
                  id="rev-comment"
                  required
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={`What worked well or frustrated your team with ${review.name}?`}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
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

          {communityReviews.map((ur) => (
            <div
              key={ur.id}
              className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-gutter-sm"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  <span className="font-label text-label-lg text-light-on-surface">
                    {ur.author} · {ur.role}
                  </span>
                  {ur.verified && (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                      Verified
                    </span>
                  )}
                </div>
                <span className="font-mono text-mono-md text-light-secondary tabular-nums shrink-0">
                  {ur.rating.toFixed(1)} ★
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">{ur.comment}</p>
              <span className="font-mono text-mono-sm text-light-outline">{ur.date}</span>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Pricing Breakdown */}
      {activeTab === 'pricing' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {review.pricingTiers.map((tier) => (
            <div
              key={tier.name}
              className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-gutter-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-headline text-headline-sm text-light-on-surface">
                  {tier.name}
                </span>
                <span className="font-mono text-mono-md text-light-primary tabular-nums">
                  {tier.price}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">{tier.notes}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
