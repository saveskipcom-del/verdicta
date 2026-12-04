'use client';

import { useState, useMemo, useEffect } from 'react';
import { SITE_URL, getReviewPublicUrl, type ProductReview, type UserReview } from '@/data/reviews';
import type { PublicUser } from '@/lib/d1';
import { RecaptchaV2 } from '@/components/RecaptchaV2';
import { InteractiveStarPicker, TrustStars } from '@/components/TrustStars';
import { PaginationBar } from '@/components/PaginationBar';
import { paginateItems } from '@/lib/pagination';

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
  const [liveRating, setLiveRating] = useState<number>(review.userRating);
  const [liveCount, setLiveCount] = useState<number>(review.userReviewCount);
  const [reviewSort, setReviewSort] = useState<ReviewSort>('helpful');
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [keywordFilter, setKeywordFilter] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [onlyWithReply, setOnlyWithReply] = useState(false);
  const [onlyRecommended, setOnlyRecommended] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewPageSize, setReviewPageSize] = useState(8);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const [ownedIds, setOwnedIds] = useState<Record<string, boolean>>({});
  const [votedIds, setVotedIds] = useState<Record<string, boolean>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Flagging state
  const [flaggingId, setFlaggingId] = useState<string | null>(null);
  const [flagReason, setFlagReason] = useState<string>(FLAG_REASONS[0]);
  const [flagDetails, setFlagDetails] = useState('');
  const [flagMessage, setFlagMessage] = useState<string | null>(null);

  // Create Form state
  const [showForm, setShowForm] = useState(false);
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
  const [honeypot, setHoneypot] = useState('');
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  const [recaptchaReset, setRecaptchaReset] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  // Inline Edit / Delete state for own reviews
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editRating, setEditRating] = useState(5);
  const [editExpDate, setEditExpDate] = useState('');
  const [editPros, setEditPros] = useState('');
  const [editCons, setEditCons] = useState('');
  const [editRecommended, setEditRecommended] = useState(true);
  const [editComment, setEditComment] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Verified Profile Owner / Admin Official Reply state & Sign-in user state
  const [authUser, setAuthUser] = useState<PublicUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [canOfficialReply, setCanOfficialReply] = useState(false);
  const [officialReplyingId, setOfficialReplyingId] = useState<string | null>(null);
  const [officialReplyText, setOfficialReplyText] = useState('');
  const [savingOfficialReply, setSavingOfficialReply] = useState(false);

  // Hydrate persistent reviewer votes, flags, owned review IDs, RBAC owner status & saved profile
  useEffect(() => {
    let active = true;

    function loadContext() {
      fetch('/api/reviews/my')
        .then(
          (res) =>
            (res.ok ? res.json() : null) as Promise<{
              user?: PublicUser | null;
              claimedSlugs?: string[];
              profile?: { displayName?: string; roleTitle?: string } | null;
              ownedReviewIds?: string[];
              votedReviewIds?: string[];
              flaggedReviewIds?: string[];
            } | null>
        )
        .then((data) => {
          if (!active) return;
          if (!data) {
            setAuthChecked(true);
            return;
          }
          setAuthUser(data.user || null);
          setAuthChecked(true);
          if (data.ownedReviewIds) {
            const map: Record<string, boolean> = {};
            for (const id of data.ownedReviewIds) map[id] = true;
            setOwnedIds(map);
          }
          if (data.votedReviewIds) {
            const map: Record<string, boolean> = {};
            for (const id of data.votedReviewIds) map[id] = true;
            setVotedIds(map);
          }
          if (data.flaggedReviewIds) {
            const map: Record<string, boolean> = {};
            for (const id of data.flaggedReviewIds) map[id] = true;
            setFlaggedIds(map);
          }
          if (data.user) {
            setAuthorName((prev) => prev || data.user?.name || '');
            setAuthorRole((prev) => prev || data.user?.roleTitle || '');
          } else if (data.profile?.displayName) {
            setAuthorName((prev) => prev || data.profile?.displayName || '');
            setAuthorRole((prev) => prev || data.profile?.roleTitle || '');
          }
          const isAllowedReply = Boolean(
            data.user &&
              (data.user.role === 'admin' || (data.claimedSlugs || []).includes(review.slug))
          );
          setCanOfficialReply(isAllowedReply);
        })
        .catch(() => {
          if (active) setAuthChecked(true);
        });
    }

    loadContext();
    window.addEventListener('verdicta-auth-changed', loadContext);

    // Highlight linked permalink review if present (#id)
    if (typeof window !== 'undefined' && window.location.hash) {
      const targetId = window.location.hash.replace(/^#/, '');
      if (targetId && targetId !== 'user-reviews') {
        const idx = communityReviews.findIndex((r) => r.id === targetId);
        if (idx >= 0) {
          setReviewPage(Math.floor(idx / reviewPageSize) + 1);
          setHighlightedId(targetId);
          setTimeout(() => {
            document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 150);
          setTimeout(() => setHighlightedId(null), 4500);
        }
      }
    }

    return () => {
      active = false;
      window.removeEventListener('verdicta-auth-changed', loadContext);
    };
  }, [communityReviews.length, review.slug]);

  async function handleSaveOfficialReply(e: React.FormEvent, reviewId: string) {
    e.preventDefault();
    if (savingOfficialReply) return;
    setSavingOfficialReply(true);
    setSubmitError(null);
    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          replyText: officialReplyText.trim(),
          replyAuthor: `${review.name} Team`,
        }),
      });
      const data = (await res.json()) as { error?: string; review?: UserReview };
      if (!res.ok || !data.review) {
        setSubmitError(data.error || 'Could not publish official reply.');
        return;
      }
      setCommunityReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, ...data.review! } : r))
      );
      setOfficialReplyingId(null);
      setOfficialReplyText('');
      setSubmittedNotice(`Official response published for ${review.name}.`);
    } catch {
      setSubmitError('Network error while publishing official reply.');
    } finally {
      setSavingOfficialReply(false);
    }
  }

  const recommendSummary = useMemo(() => {
    if (communityReviews.length === 0) return null;
    const recCount = communityReviews.filter((r) => r.recommended !== false).length;
    return Math.round((recCount / communityReviews.length) * 100);
  }, [communityReviews]);

  const myReviewsCount = useMemo(
    () => communityReviews.filter((r) => ownedIds[r.id]).length,
    [communityReviews, ownedIds]
  );

  const sortedReviews = useMemo(() => {
    const q = keywordFilter.trim().toLowerCase();
    const base = communityReviews.filter((r) => {
      if (verifiedOnly && !r.verified) return false;
      if (onlyWithReply && !r.replyText) return false;
      if (onlyRecommended && r.recommended === false) return false;
      if (onlyMine && !ownedIds[r.id]) return false;
      if (starFilter !== null && Math.round(r.rating) !== starFilter) return false;
      if (q) {
        const hay = `${r.title || ''} ${r.comment} ${r.pros || ''} ${r.cons || ''} ${r.author} ${r.role} ${r.replyText || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...base].sort((a, b) => {
      if (reviewSort === 'highest') return b.rating - a.rating;
      if (reviewSort === 'lowest') return a.rating - b.rating;
      if (reviewSort === 'helpful') return (b.helpfulCount ?? 0) - (a.helpfulCount ?? 0);
      return 0;
    });
  }, [
    communityReviews,
    reviewSort,
    verifiedOnly,
    onlyWithReply,
    onlyRecommended,
    onlyMine,
    ownedIds,
    starFilter,
    keywordFilter,
  ]);

  const reviewPagination = useMemo(
    () => paginateItems(sortedReviews, reviewPage, reviewPageSize),
    [sortedReviews, reviewPage, reviewPageSize]
  );
  const visibleReviews = reviewPagination.items;

  useEffect(() => {
    if (reviewPage > reviewPagination.totalPages) {
      setReviewPage(1);
    }
  }, [reviewPage, reviewPagination.totalPages]);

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
          pros: pros.trim() || undefined,
          cons: cons.trim() || undefined,
          recommended,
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
        date: 'Just now',
        experienceDate,
        pros: pros.trim() || undefined,
        cons: cons.trim() || undefined,
        recommended,
        verified: true,
        comment: comment.trim(),
        helpfulCount: 0,
      };
      setCommunityReviews((prev) => [newEntry, ...prev]);
      setOwnedIds((prev) => ({ ...prev, [newEntry.id]: true }));
      const nextCount = liveCount + 1;
      setLiveRating(Number(((liveRating * liveCount + newEntry.rating) / nextCount).toFixed(2)));
      setLiveCount(nextCount);

      setReviewTitle('');
      setRating(5);
      setPros('');
      setCons('');
      setRecommended(true);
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

  function openEditor(ur: UserReview) {
    setEditingId(ur.id);
    setConfirmDeleteId(null);
    setEditTitle(ur.title || '');
    setEditRating(ur.rating);
    setEditExpDate(ur.experienceDate || new Date().toISOString().slice(0, 7));
    setEditPros(ur.pros || '');
    setEditCons(ur.cons || '');
    setEditRecommended(ur.recommended !== false);
    setEditComment(ur.comment);
    setSubmitError(null);
  }

  async function handleSaveEdit(e: React.FormEvent, reviewId: string) {
    e.preventDefault();
    if (savingEdit || editComment.trim().length < 10) return;
    setSavingEdit(true);
    setSubmitError(null);

    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle.trim() || undefined,
          rating: editRating,
          experienceDate: editExpDate,
          pros: editPros.trim() || undefined,
          cons: editCons.trim() || undefined,
          recommended: editRecommended,
          comment: editComment.trim(),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        review?: UserReview;
        productRating?: number;
        productReviewCount?: number;
      };
      if (!res.ok || !data.review) {
        setSubmitError(data.error || 'Could not update your review.');
        return;
      }

      setCommunityReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? data.review! : r))
      );
      if (typeof data.productRating === 'number') setLiveRating(data.productRating);
      if (typeof data.productReviewCount === 'number') setLiveCount(data.productReviewCount);
      setEditingId(null);
      setSubmittedNotice('Your review changes have been saved.');
    } catch {
      setSubmitError('Network error while updating review.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteOwnReview(reviewId: string) {
    if (deletingId) return;
    setDeletingId(reviewId);
    setSubmitError(null);

    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
        method: 'DELETE',
      });
      const data = (await res.json()) as {
        error?: string;
        productRating?: number;
        productReviewCount?: number;
      };
      if (!res.ok) {
        setSubmitError(data.error || 'Could not delete your review.');
        return;
      }
      setCommunityReviews((prev) => prev.filter((r) => r.id !== reviewId));
      setOwnedIds((prev) => {
        const next = { ...prev };
        delete next[reviewId];
        return next;
      });
      if (typeof data.productRating === 'number') setLiveRating(data.productRating);
      if (typeof data.productReviewCount === 'number') setLiveCount(data.productReviewCount);
      setConfirmDeleteId(null);
      setSubmittedNotice('Your review has been removed.');
    } catch {
      setSubmitError('Network error while deleting review.');
    } finally {
      setDeletingId(null);
    }
  }

  async function handleHelpfulVote(reviewId: string) {
    const currentlyVoted = Boolean(votedIds[reviewId]);
    setVotedIds((prev) => ({ ...prev, [reviewId]: !currentlyVoted }));

    try {
      const res = await fetch('/api/reviews/helpful', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewId }),
      });
      const data = (await res.json()) as { helpfulCount?: number; voted?: boolean };
      if (res.ok && typeof data.helpfulCount === 'number') {
        setCommunityReviews((prev) =>
          prev.map((r) => (r.id === reviewId ? { ...r, helpfulCount: data.helpfulCount } : r))
        );
        if (typeof data.voted === 'boolean') {
          setVotedIds((prev) => ({ ...prev, [reviewId]: data.voted! }));
        }
      } else {
        setVotedIds((prev) => ({ ...prev, [reviewId]: currentlyVoted }));
      }
    } catch {
      setVotedIds((prev) => ({ ...prev, [reviewId]: currentlyVoted }));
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

  async function copyReviewPermalink(ur: UserReview) {
    const shareUrl = `${getReviewPublicUrl(review)}#${ur.id}`;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: ur.title || `${review.name} review by ${ur.author}`,
          text: ur.comment.slice(0, 140),
          url: shareUrl,
        });
        setCopiedId(ur.id);
        setTimeout(() => setCopiedId(null), 2000);
        return;
      }
    } catch {
      // Fallback cleanly to clipboard copy when share dialog dismissed/unsupported
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(ur.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard error
    }
  }

  const hasActiveFilters =
    starFilter !== null ||
    Boolean(keywordFilter.trim()) ||
    verifiedOnly ||
    onlyWithReply ||
    onlyRecommended ||
    onlyMine;

  function resetAllFilters() {
    setStarFilter(null);
    setKeywordFilter('');
    setVerifiedOnly(false);
    setOnlyWithReply(false);
    setOnlyRecommended(false);
    setOnlyMine(false);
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
            Verified practitioner experiences, ratings distribution, pros/cons, and official profile replies.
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
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Verdicta TrustScore
            </span>
            {recommendSummary !== null && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#00B67A]/12 text-[#008A5C] dark:text-[#4AE3A8] font-label text-label-sm">
                <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                  recommend
                </span>
                {recommendSummary}% recommend
              </span>
            )}
          </div>
          <TrustStars rating={liveRating} size="lg" showLabel showScore />
          <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            Based on {liveCount.toLocaleString()} {liveCount === 1 ? 'review' : 'reviews'} · Click any star bar to filter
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
        <div className="p-gutter-md rounded border border-light-secondary bg-light-secondary-container/30 text-light-on-secondary-container font-body text-body-sm flex items-center justify-between gap-2">
          <span>{submittedNotice}</span>
          <a
            href={
              typeof window !== 'undefined' &&
              window.location.hostname.toLowerCase().endsWith('.verdicta.org')
                ? `${SITE_URL}/my-reviews`
                : '/my-reviews'
            }
            className="font-label text-label-sm text-light-primary hover:underline shrink-0"
          >
            Manage my reviews
          </a>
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

      {showForm &&
        (!authChecked ? (
          <div className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-low font-body text-body-sm text-light-on-surface-variant">
            Checking your account session...
          </div>
        ) : !authUser ? (
          <div className="p-gutter-lg rounded-md border border-light-primary/35 bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-1">
              <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Sign in required to review {review.name}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                We require an authenticated Verdicta account to keep reviews genuine and let you edit or delete your review anytime.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={`${SITE_URL}/auth?mode=signin&redirect=${encodeURIComponent(`${getReviewPublicUrl(review)}#user-reviews`)}`}
                className="px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md hover:border-light-primary"
              >
                Sign In
              </a>
              <a
                href={`${SITE_URL}/auth?mode=signup&redirect=${encodeURIComponent(`${getReviewPublicUrl(review)}#user-reviews`)}`}
                className="px-4 py-2 rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md"
              >
                Create Free Account
              </a>
            </div>
          </div>
        ) : (
        <form
          onSubmit={handleAddReview}
          className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-gutter-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-col gap-1">
              <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                Rate your recent {review.name} experience
              </h3>
              <InteractiveStarPicker value={rating} onChange={setRating} />
            </div>

            <div className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                Would you recommend {review.name}?
              </span>
              <div className="inline-flex rounded border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
                <button
                  type="button"
                  onClick={() => setRecommended(true)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 font-label text-label-sm transition-colors ${
                    recommended
                      ? 'bg-[#00B67A] text-white'
                      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    thumb_up
                  </span>
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setRecommended(false)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 font-label text-label-sm transition-colors ${
                    !recommended
                      ? 'bg-light-error text-light-on-error'
                      : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    thumb_down
                  </span>
                  No
                </button>
              </div>
            </div>
          </div>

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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="rev-pros"
                className="font-label text-label-sm text-[#008A5C] dark:text-[#4AE3A8]"
              >
                What did you like? (Pros)
              </label>
              <input
                id="rev-pros"
                type="text"
                maxLength={300}
                value={pros}
                onChange={(e) => setPros(e.target.value)}
                placeholder="e.g. Fast UI, transparent pricing, responsive support"
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-2 text-body-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="rev-cons"
                className="font-label text-label-sm text-light-tertiary dark:text-dark-tertiary"
              >
                What could be improved? (Cons)
              </label>
              <input
                id="rev-cons"
                type="text"
                maxLength={300}
                value={cons}
                onChange={(e) => setCons(e.target.value)}
                placeholder="e.g. Learning curve on initial setup, reporting exports"
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low px-3 py-2 text-body-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="rev-comment"
                className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
              >
                Tell us about your experience (min 10 chars) *
              </label>
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                {comment.length}/2000
              </span>
            </div>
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
        ))}

      {/* Search + Sort + Filter Chips */}
      <div className="flex flex-col gap-gutter-sm">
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
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={verifiedOnly}
              onClick={() => setVerifiedOnly((v) => !v)}
              className={`px-2.5 py-1 rounded-full border font-label text-label-sm transition-colors ${
                verifiedOnly
                  ? 'bg-light-primary text-light-on-primary border-light-primary'
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              Verified only
            </button>
            <button
              type="button"
              aria-pressed={onlyRecommended}
              onClick={() => setOnlyRecommended((v) => !v)}
              className={`px-2.5 py-1 rounded-full border font-label text-label-sm transition-colors ${
                onlyRecommended
                  ? 'bg-[#00B67A] text-white border-[#00B67A]'
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              Recommends
            </button>
            <button
              type="button"
              aria-pressed={onlyWithReply}
              onClick={() => setOnlyWithReply((v) => !v)}
              className={`px-2.5 py-1 rounded-full border font-label text-label-sm transition-colors ${
                onlyWithReply
                  ? 'bg-light-primary text-light-on-primary border-light-primary'
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              With company reply
            </button>
            {myReviewsCount > 0 && (
              <button
                type="button"
                aria-pressed={onlyMine}
                onClick={() => setOnlyMine((v) => !v)}
                className={`px-2.5 py-1 rounded-full border font-label text-label-sm transition-colors ${
                  onlyMine
                    ? 'bg-light-secondary text-light-on-secondary border-light-secondary'
                    : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                Your reviews ({myReviewsCount})
              </button>
            )}
            {starFilter !== null && (
              <button
                type="button"
                onClick={() => setStarFilter(null)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-primary/10 text-light-primary font-label text-label-sm"
              >
                <span>{starFilter}★ only</span>
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  close
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {sortedReviews.length === 0 ? (
        <div className="p-gutter-lg rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-1">
            <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              {hasActiveFilters
                ? 'No reviews match your current filters'
                : `No written community reviews yet for ${review.name}`}
            </span>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {hasActiveFilters
                ? 'Clear active filters to inspect all practitioner feedback.'
                : `Used ${review.name} in production? Share the first verified practitioner review.`}
            </p>
          </div>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetAllFilters}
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
          {visibleReviews.map((ur) => {
            const voted = Boolean(votedIds[ur.id]);
            const flagged = Boolean(flaggedIds[ur.id]);
            const isOwner = Boolean(ownedIds[ur.id]);
            const isEditing = editingId === ur.id;
            const isHighlighted = highlightedId === ur.id;

            return (
              <article
                key={ur.id}
                id={ur.id}
                className={`p-gutter-lg rounded-md border bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-sm scroll-mt-24 transition-shadow ${
                  isHighlighted
                    ? 'border-light-primary ring-2 ring-light-primary/40 shadow-md'
                    : 'border-light-outline-variant dark:border-dark-outline-variant'
                }`}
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
                    {isOwner && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-light-primary/12 text-light-primary font-label text-label-sm">
                        Your review
                      </span>
                    )}
                    {ur.recommended !== undefined && (
                      <span
                        className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full font-label text-label-sm ${
                          ur.recommended
                            ? 'bg-[#00B67A]/10 text-[#008A5C] dark:text-[#4AE3A8]'
                            : 'bg-light-error-container/60 text-light-error'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                          {ur.recommended ? 'thumb_up' : 'thumb_down'}
                        </span>
                        {ur.recommended ? 'Recommends' : 'Doesn’t recommend'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 font-mono text-mono-sm text-light-outline dark:text-dark-outline shrink-0">
                    {ur.updatedAt && (
                      <span className="italic text-light-on-surface-variant">
                        Edited {ur.updatedAt} ·
                      </span>
                    )}
                    <span>{ur.date}</span>
                  </div>
                </div>

                {isEditing ? (
                  <form
                    onSubmit={(e) => handleSaveEdit(e, ur.id)}
                    className="mt-1 p-gutter-md rounded border border-light-primary/50 bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <InteractiveStarPicker value={editRating} onChange={setEditRating} />
                      <div className="inline-flex rounded border border-light-outline-variant overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setEditRecommended(true)}
                          className={`px-2.5 py-1 font-label text-label-sm ${
                            editRecommended ? 'bg-[#00B67A] text-white' : 'bg-light-surface-container-lowest'
                          }`}
                        >
                          Recommends
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditRecommended(false)}
                          className={`px-2.5 py-1 font-label text-label-sm ${
                            !editRecommended ? 'bg-light-error text-light-on-error' : 'bg-light-surface-container-lowest'
                          }`}
                        >
                          Doesn&apos;t recommend
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <input
                        type="text"
                        maxLength={120}
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="Review headline"
                        className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 text-body-sm"
                      />
                      <input
                        type="month"
                        value={editExpDate}
                        onChange={(e) => setEditExpDate(e.target.value)}
                        className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 text-body-sm"
                      />
                      <input
                        type="text"
                        maxLength={300}
                        value={editPros}
                        onChange={(e) => setEditPros(e.target.value)}
                        placeholder="Pros (optional)"
                        className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 text-body-sm"
                      />
                      <input
                        type="text"
                        maxLength={300}
                        value={editCons}
                        onChange={(e) => setEditCons(e.target.value)}
                        placeholder="Cons (optional)"
                        className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 text-body-sm"
                      />
                    </div>

                    <textarea
                      required
                      minLength={10}
                      maxLength={2000}
                      rows={3}
                      value={editComment}
                      onChange={(e) => setEditComment(e.target.value)}
                      className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-sm"
                    />

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 rounded border border-light-outline-variant font-label text-label-sm"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingEdit || editComment.trim().length < 10}
                        className="px-3.5 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-sm disabled:opacity-60"
                      >
                        {savingEdit ? 'Saving...' : 'Save changes'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    {ur.title && (
                      <h4 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                        {ur.title}
                      </h4>
                    )}

                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {ur.comment}
                    </p>

                    {(ur.pros || ur.cons) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {ur.pros && (
                          <div className="p-2.5 rounded border border-[#00B67A]/30 bg-[#00B67A]/5 text-body-sm">
                            <span className="font-label text-label-sm text-[#008A5C] dark:text-[#4AE3A8] block">
                              + Pros
                            </span>
                            <span className="text-light-on-surface dark:text-dark-on-surface">
                              {ur.pros}
                            </span>
                          </div>
                        )}
                        {ur.cons && (
                          <div className="p-2.5 rounded border border-light-tertiary/30 bg-light-tertiary/5 text-body-sm">
                            <span className="font-label text-label-sm text-light-tertiary dark:text-dark-tertiary block">
                              − Cons
                            </span>
                            <span className="text-light-on-surface dark:text-dark-on-surface">
                              {ur.cons}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {ur.experienceDate && (
                      <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <strong>Date of experience:</strong> {ur.experienceDate}
                      </span>
                    )}
                  </>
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
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={voted}
                      onClick={() => handleHelpfulVote(ur.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-label-sm font-label transition-colors ${
                        voted
                          ? 'border-light-secondary text-light-secondary bg-light-secondary-container/25'
                          : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary hover:text-light-primary'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        thumb_up
                      </span>
                      <span>{voted ? 'Voted Helpful' : 'Helpful'} ({ur.helpfulCount ?? 0})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => copyReviewPermalink(ur)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary hover:text-light-primary font-label text-label-sm transition-colors"
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        share
                      </span>
                      <span>{copiedId === ur.id ? 'Copied!' : 'Share'}</span>
                    </button>

                    {isOwner && !isEditing && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditor(ur)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-primary/60 text-light-primary font-label text-label-sm hover:bg-light-primary/10 transition-colors"
                        >
                          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                            edit
                          </span>
                          Edit
                        </button>
                        {confirmDeleteId === ur.id ? (
                          <span className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === ur.id}
                              onClick={() => handleDeleteOwnReview(ur.id)}
                              className="px-2.5 py-1 rounded bg-light-error text-light-on-error font-label text-label-sm disabled:opacity-60"
                            >
                              {deletingId === ur.id ? 'Deleting...' : 'Confirm Delete'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded border border-light-outline-variant font-label text-label-sm"
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(ur.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-error/50 text-light-error font-label text-label-sm hover:bg-light-error/10 transition-colors"
                          >
                            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                              delete
                            </span>
                            Delete
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  {canOfficialReply && (
                    <button
                      type="button"
                      onClick={() => {
                        if (officialReplyingId === ur.id) {
                          setOfficialReplyingId(null);
                        } else {
                          setOfficialReplyingId(ur.id);
                          setOfficialReplyText(ur.replyText || '');
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#00B67A]/60 text-[#008A5C] font-label text-label-sm hover:bg-[#00B67A]/10 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        reply
                      </span>
                      <span>{ur.replyText ? 'Edit Official Reply' : `Reply as ${review.name}`}</span>
                    </button>
                  )}

                  {!isOwner && (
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
                  )}
                </div>

                {canOfficialReply && officialReplyingId === ur.id && (
                  <form
                    onSubmit={(e) => handleSaveOfficialReply(e, ur.id)}
                    className="mt-1 p-3 rounded border border-[#00B67A]/40 bg-[#00B67A]/5 flex flex-col gap-2"
                  >
                    <label className="font-label text-label-sm text-[#008A5C]">
                      Official Public Response as {review.name} Team
                    </label>
                    <textarea
                      rows={2}
                      maxLength={1500}
                      value={officialReplyText}
                      onChange={(e) => setOfficialReplyText(e.target.value)}
                      placeholder="Write a helpful public response (leave blank and save to remove reply)..."
                      className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 text-body-sm"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setOfficialReplyingId(null)}
                        className="px-3 py-1 rounded border border-light-outline-variant font-label text-label-sm"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingOfficialReply}
                        className="px-3 py-1 rounded bg-[#00B67A] text-white font-label text-label-sm disabled:opacity-60"
                      >
                        {savingOfficialReply ? 'Saving...' : 'Publish Official Reply'}
                      </button>
                    </div>
                  </form>
                )}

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

          <PaginationBar
            page={reviewPagination.page}
            totalPages={reviewPagination.totalPages}
            totalItems={reviewPagination.totalItems}
            startIndex={reviewPagination.startIndex}
            endIndex={reviewPagination.endIndex}
            itemLabel="reviews"
            pageSize={reviewPageSize}
            pageSizeOptions={[8, 16, 32]}
            onPageSizeChange={(nextSize) => {
              setReviewPageSize(nextSize);
              setReviewPage(1);
            }}
            onPageChange={(nextPage) => {
              setReviewPage(nextPage);
              document.getElementById('user-reviews')?.scrollIntoView({ behavior: 'smooth' });
            }}
          />
        </div>
      )}
    </section>
  );
}
