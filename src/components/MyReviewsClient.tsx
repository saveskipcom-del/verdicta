'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { getReviewPublicUrl } from '@/data/reviews';
import { InteractiveStarPicker, TrustStars } from '@/components/TrustStars';
import { PaginationBar } from '@/components/PaginationBar';
import { paginateItems } from '@/lib/pagination';
import type { MyReviewItem, ProfileClaimItem, PublicUser } from '@/lib/d1';
import {
  computeReviewerTier,
  ENGAGEMENT_EVENT_NAME,
  mergeServerEngagementIntoLocal,
  readTasteGraph,
  toggleBookmarkLocal,
  toggleCompareLocal,
} from '@/lib/engagement';

interface ShortlistProfile {
  slug: string;
  name: string;
  subCategory: string;
  websiteDomain?: string;
  editorialScore: number;
  startingPrice: string;
  url: string;
}

interface MyReviewsResponse {
  ok: boolean;
  hasSession: boolean;
  user?: PublicUser | null;
  claimedSlugs?: string[];
  profile: { displayName: string; roleTitle: string } | null;
  reviews?: MyReviewItem[];
  error?: string;
}

export function MyReviewsClient() {
  const [loading, setLoading] = useState(true);
  const [authUser, setAuthUser] = useState<PublicUser | null>(null);
  const [claims, setClaims] = useState<ProfileClaimItem[]>([]);
  const [verifyingClaimId, setVerifyingClaimId] = useState<string | null>(null);
  const [reviews, setReviews] = useState<MyReviewItem[]>([]);
  const [displayName, setDisplayName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Inline Edit & Delete state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editRating, setEditRating] = useState(5);
  const [editExpDate, setEditExpDate] = useState('');
  const [editPros, setEditPros] = useState('');
  const [editCons, setEditCons] = useState('');
  const [editRecommended, setEditRecommended] = useState<boolean | null>(null);
  const [editComment, setEditComment] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reviewsPage, setReviewsPage] = useState(1);
  const [savedSlugs, setSavedSlugs] = useState<string[]>([]);
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [catalog, setCatalog] = useState<ShortlistProfile[]>([]);

  async function loadMyData() {
    setLoading(true);
    setError(null);
    try {
      const [res, claimsRes, engRes] = await Promise.all([
        fetch('/api/reviews/my?include=reviews', { cache: 'no-store' }),
        fetch('/api/claims', { cache: 'no-store' }),
        fetch('/api/engagement', { cache: 'no-store' }),
      ]);
      const data = (await res.json()) as MyReviewsResponse;
      if (!res.ok) {
        setError(data.error || 'Could not load your reviews.');
        return;
      }
      setAuthUser(data.user || null);
      setReviews(data.reviews || []);
      if (claimsRes.ok) {
        const cj = (await claimsRes.json()) as { claims?: ProfileClaimItem[] };
        setClaims(cj.claims || []);
      }
      if (engRes.ok) {
        const ej = (await engRes.json()) as {
          engagement?: {
            bookmarks?: string[];
            recentSlugs?: string[];
            recentQueries?: string[];
            categoryScores?: Record<string, number>;
          } | null;
        };
        if (ej.engagement) {
          const merged = mergeServerEngagementIntoLocal(ej.engagement);
          setSavedSlugs(merged.bookmarks);
          setCompareSlugs(merged.compareSlugs);
        }
      }
      if (data.profile) {
        setDisplayName(data.profile.displayName || '');
        setRoleTitle(data.profile.roleTitle || '');
      } else if (data.reviews && data.reviews.length > 0) {
        setDisplayName(data.reviews[0].author || '');
        setRoleTitle(data.reviews[0].role || '');
      }
    } catch {
      setError('Network error while loading your reviews.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyClaimDns(claimId: string) {
    setVerifyingClaimId(claimId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/claims/${encodeURIComponent(claimId)}/verify-dns`, {
        method: 'POST',
      });
      const json = (await res.json()) as { verified?: boolean; message?: string; error?: string };
      if (!res.ok) {
        setError(json.error || 'DNS verification check failed.');
        return;
      }
      if (json.verified) {
        setNotice(json.message || 'DNS verified!');
        await loadMyData();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('verdicta-auth-changed'));
        }
      } else {
        setError(json.message || 'TXT record not found yet.');
      }
    } catch {
      setError('Network error while checking DNS.');
    } finally {
      setVerifyingClaimId(null);
    }
  }

  useEffect(() => {
    void loadMyData();
    const syncLocal = () => {
      const t = readTasteGraph();
      setSavedSlugs(t.bookmarks);
      setCompareSlugs(t.compareSlugs);
    };
    syncLocal();
    window.addEventListener(ENGAGEMENT_EVENT_NAME, syncLocal);
    return () => window.removeEventListener(ENGAGEMENT_EVENT_NAME, syncLocal);
  }, []);

  useEffect(() => {
    if (savedSlugs.length === 0 || catalog.length > 0) return;
    let active = true;
    fetch('/api/profiles')
      .then((res) => (res.ok ? res.json() : null) as Promise<{ profiles?: ShortlistProfile[] } | null>)
      .then((data) => {
        if (active && Array.isArray(data?.profiles)) {
          setCatalog(data.profiles);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [savedSlugs.length, catalog.length]);

  const stats = useMemo(() => {
    const total = reviews.length;
    const helpful = reviews.reduce((sum, r) => sum + (r.helpfulCount ?? 0), 0);
    const replies = reviews.filter((r) => Boolean(r.replyText)).length;
    const avg =
      total > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / total : 0;
    return { total, helpful, replies, avg };
  }, [reviews]);

  const reviewerTier = useMemo(
    () => computeReviewerTier(stats.total, stats.helpful),
    [stats.total, stats.helpful]
  );

  const reviewedSlugSet = useMemo(
    () => new Set(reviews.map((r) => r.productSlug)),
    [reviews]
  );

  const shortlistItems = useMemo(
    () =>
      savedSlugs.map((slug) => {
        const found = catalog.find((c) => c.slug === slug);
        return (
          found || {
            slug,
            name: slug.replace(/-/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()),
            subCategory: 'Saved profile',
            editorialScore: 0,
            startingPrice: '',
            url: getReviewPublicUrl({ slug }),
          }
        );
      }),
    [savedSlugs, catalog]
  );

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (displayName.trim().length < 2 || savingProfile) return;
    setSavingProfile(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/reviews/my', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: displayName.trim(),
          roleTitle: roleTitle.trim() || 'Community Member',
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not save reviewer profile.');
        return;
      }
      setNotice('Default reviewer name and role saved across verdicta.org & all profile pages.');
    } catch {
      setError('Network error while saving profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  function startEdit(r: MyReviewItem) {
    setEditingId(r.id);
    setConfirmDeleteId(null);
    setEditTitle(r.title || '');
    setEditRating(r.rating);
    setEditExpDate(r.experienceDate || new Date().toISOString().slice(0, 7));
    setEditPros(r.pros || '');
    setEditCons(r.cons || '');
    setEditRecommended(typeof r.recommended === 'boolean' ? r.recommended : null);
    setEditComment(r.comment);
    setError(null);
    setNotice(null);
  }

  async function handleSaveEdit(e: React.FormEvent, reviewId: string) {
    e.preventDefault();
    if (savingEdit || editComment.trim().length < 10) return;
    setSavingEdit(true);
    setError(null);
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
      const data = (await res.json()) as { error?: string; review?: MyReviewItem };
      if (!res.ok || !data.review) {
        setError(data.error || 'Could not update review.');
        return;
      }
      setReviews((prev) =>
        prev.map((item) =>
          item.id === reviewId ? { ...item, ...data.review! } : item
        )
      );
      setEditingId(null);
      setNotice('Review updated and profile TrustScore recalculated.');
    } catch {
      setError('Network error while saving review.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(reviewId: string) {
    if (deletingId) return;
    setDeletingId(reviewId);
    setError(null);
    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
        method: 'DELETE',
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not delete review.');
        return;
      }
      setReviews((prev) => prev.filter((item) => item.id !== reviewId));
      setConfirmDeleteId(null);
      setNotice('Review deleted and profile rating updated.');
    } catch {
      setError('Network error while deleting review.');
    } finally {
      setDeletingId(null);
    }
  }

  const reviewsPagination = useMemo(
    () => paginateItems(reviews, reviewsPage, 6),
    [reviews, reviewsPage]
  );

  return (
    <div className="flex flex-col gap-gutter-xl">
      {notice && (
        <div className="p-gutter-md rounded-md border border-light-secondary bg-light-secondary-container/30 text-light-on-secondary-container font-body text-body-sm">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-gutter-md rounded-md border border-light-error bg-light-error-container text-light-on-error-container font-body text-body-sm">
          {error}
        </div>
      )}

      {/* Signed-In Account Role Banner */}
      <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-wrap items-center justify-between gap-gutter-sm">
        {authUser ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-label text-label-md text-light-on-surface">
                Signed in as <strong>{authUser.name}</strong> ({authUser.email})
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-light-primary/12 text-light-primary font-mono text-mono-sm uppercase">
                {authUser.role}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/claim"
                className="px-3 py-1.5 rounded border border-light-primary/60 text-light-primary font-label text-label-sm hover:bg-light-primary/10"
              >
                Claim a Profile
              </Link>
              <Link
                href="/auth"
                className="px-3 py-1.5 rounded border border-light-outline-variant font-label text-label-sm"
              >
                Account Settings
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-md text-light-on-surface">
                Browsing as Guest Reviewer
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Sign in or create an account to sync reviews across devices or claim a company profile.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/auth?mode=signin"
                className="px-3.5 py-1.5 rounded border border-light-outline-variant font-label text-label-sm hover:border-light-primary"
              >
                Sign In
              </Link>
              <Link
                href="/auth?mode=signup"
                className="px-3.5 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
              >
                Create Account
              </Link>
            </div>
          </>
        )}
      </div>

      {/* Owner Claimed Profiles & Verification Queue */}
      {authUser && (claims.length > 0 || authUser.role === 'owner' || authUser.role === 'admin') && (
        <section className="p-gutter-lg rounded-md border border-[#00B67A]/35 bg-[#00B67A]/5 flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Claimed Profiles &amp; Domain Verification ({claims.length})
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Verified profile owners can post official responses directly on customer reviews.
              </p>
            </div>
            <Link
              href="/claim"
              className="px-3.5 py-1.5 rounded bg-[#00B67A] text-white font-label text-label-sm"
            >
              Claim Another Profile
            </Link>
          </div>

          {claims.length > 0 && (
            <div className="flex flex-col gap-2 pt-1">
              {claims.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded border border-light-outline-variant bg-light-surface-container-lowest flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex flex-col gap-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={getReviewPublicUrl({ slug: c.productSlug, websiteDomain: c.websiteDomain })}
                        className="font-label text-label-md text-light-primary hover:underline"
                      >
                        {c.productName} ({c.websiteDomain})
                      </a>
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-[11px] uppercase ${
                          c.status === 'approved'
                            ? 'bg-[#00B67A]/15 text-[#008A5C]'
                            : c.status === 'rejected'
                            ? 'bg-light-error-container text-light-on-error-container'
                            : 'bg-light-primary/12 text-light-primary'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                    {c.status === 'pending' && c.verificationMethod === 'dns' && (
                      <span className="font-mono text-[11px] text-light-on-surface-variant">
                        DNS TXT: <code className="select-all text-light-primary">{c.verificationToken}</code>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {c.status === 'pending' && c.verificationMethod === 'dns' && (
                      <button
                        type="button"
                        disabled={verifyingClaimId === c.id}
                        onClick={() => handleVerifyClaimDns(c.id)}
                        className="px-3 py-1 rounded bg-[#00B67A] text-white font-label text-label-sm disabled:opacity-60"
                      >
                        {verifyingClaimId === c.id ? 'Checking...' : 'Verify DNS Now'}
                      </button>
                    )}
                    {c.status === 'approved' && (
                      <a
                        href={`${getReviewPublicUrl({ slug: c.productSlug, websiteDomain: c.websiteDomain })}#user-reviews`}
                        className="px-3 py-1 rounded border border-[#00B67A] text-[#008A5C] font-label text-label-sm"
                      >
                        Reply to Reviews →
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Earned Reviewer Tier Progress Card */}
      <section
        aria-labelledby="reviewer-tier-heading"
        className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-card flex flex-col gap-gutter-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="material-symbols-outlined text-[22px] text-light-primary"
              aria-hidden="true"
            >
              workspace_premium
            </span>
            <h2
              id="reviewer-tier-heading"
              className="font-headline text-headline-sm text-light-on-surface"
            >
              Reviewer Tier
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-full border font-label text-label-sm ${reviewerTier.badgeClass}`}
            >
              {reviewerTier.label}
            </span>
          </div>
          {reviewerTier.nextTierLabel ? (
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              Next milestone: {reviewerTier.nextTierLabel}
            </span>
          ) : (
            <span className="font-mono text-mono-sm text-[#047857]">Highest Tier Achieved</span>
          )}
        </div>
        <div className="h-2.5 w-full rounded-full bg-light-surface-container overflow-hidden">
          <div
            className="h-full rounded-full bg-light-primary transition-all duration-300"
            style={{ width: `${reviewerTier.progressPct}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {reviewerTier.hint}
          </p>
          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            {stats.total} {stats.total === 1 ? 'review' : 'reviews'} · {stats.helpful} helpful{' '}
            {stats.helpful === 1 ? 'vote' : 'votes'}
          </span>
        </div>
      </section>

      {/* Reviewer Identity + Impact Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-gutter-md"
        >
          <div>
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              Your Reviewer Identity
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
              Save your display name and role once to auto-fill review forms across Verdicta and every profile subdomain.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-1">
              <label htmlFor="my-name" className="font-label text-label-sm">
                Display Name *
              </label>
              <input
                id="my-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Jordan Lee"
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="my-role" className="font-label text-label-sm">
                Role / Team Size
              </label>
              <input
                id="my-role"
                type="text"
                maxLength={80}
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g. Staff Engineer · 12 seats"
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile || displayName.trim().length < 2}
              className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md disabled:opacity-60"
            >
              {savingProfile ? 'Saving...' : 'Save Default Profile'}
            </button>
          </div>
        </form>

        <section
          aria-label="Reviewer Impact Metrics"
          className="lg:col-span-5 grid grid-cols-2 gap-gutter-sm"
        >
          <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low">
            <span className="font-label text-label-sm text-light-on-surface-variant block">
              Reviews Published
            </span>
            <span className="font-display text-headline-lg text-light-on-surface tabular-nums">
              {stats.total}
            </span>
          </div>
          <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low">
            <span className="font-label text-label-sm text-light-on-surface-variant block">
              Helpful Votes
            </span>
            <span className="font-display text-headline-lg text-[#008A5C] tabular-nums">
              {stats.helpful}
            </span>
          </div>
          <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low">
            <span className="font-label text-label-sm text-light-on-surface-variant block">
              Avg Rating Given
            </span>
            <span className="font-display text-headline-lg text-light-primary tabular-nums">
              {stats.total > 0 ? stats.avg.toFixed(1) : '—'} ★
            </span>
          </div>
          <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low">
            <span className="font-label text-label-sm text-light-on-surface-variant block">
              Team Replies
            </span>
            <span className="font-display text-headline-lg text-light-on-surface tabular-nums">
              {stats.replies}
            </span>
          </div>
        </section>
      </div>

      {/* Saved Shortlist Quick Access */}
      {shortlistItems.length > 0 && (
        <section
          aria-labelledby="saved-shortlist-heading"
          className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-gutter-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="material-symbols-outlined text-[20px] text-[#047857]"
                aria-hidden="true"
              >
                bookmark_added
              </span>
              <h2
                id="saved-shortlist-heading"
                className="font-headline text-headline-sm text-light-on-surface"
              >
                Your Saved Shortlist ({shortlistItems.length})
              </h2>
            </div>
            <Link
              href="/reviews"
              className="font-label text-label-sm text-light-primary hover:underline"
            >
              Browse more profiles →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-sm">
            {shortlistItems.map((item) => {
              const alreadyReviewed = reviewedSlugSet.has(item.slug);
              const isCompared = compareSlugs.includes(item.slug);
              return (
                <div
                  key={item.slug}
                  className="p-3.5 rounded-md border border-light-outline-variant bg-light-surface-container-low flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <a
                        href={item.url}
                        className="font-label text-label-lg text-light-on-surface hover:text-light-primary truncate block"
                      >
                        {item.name}
                      </a>
                      <span className="font-body text-body-sm text-light-on-surface-variant truncate block">
                        {item.subCategory}
                        {item.startingPrice ? ` · ${item.startingPrice}` : ''}
                      </span>
                    </div>
                    {item.editorialScore > 0 && (
                      <span className="font-mono text-mono-sm text-light-primary tabular-nums shrink-0">
                        {item.editorialScore.toFixed(1)}/10
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/70">
                    {alreadyReviewed ? (
                      <a
                        href={item.url}
                        className="font-label text-label-sm text-[#047857] hover:underline"
                      >
                        Reviewed · View →
                      </a>
                    ) : (
                      <Link
                        href={`/submit?mode=review&profile=${encodeURIComponent(item.slug)}`}
                        className="font-label text-label-sm text-light-primary hover:underline"
                      >
                        Write review →
                      </Link>
                    )}
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleCompareLocal(item.slug)}
                        aria-pressed={isCompared}
                        aria-label={isCompared ? `Remove ${item.name} from compare` : `Compare ${item.name}`}
                        className={`inline-flex items-center justify-center w-7 h-7 rounded border transition-colors ${
                          isCompared
                            ? 'border-light-primary bg-light-primary/10 text-light-primary'
                            : 'border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:border-light-primary'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                          compare_arrows
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = toggleBookmarkLocal(item.slug);
                          fetch('/api/bookmarks', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              slug: item.slug,
                              action: res.saved ? 'add' : 'remove',
                            }),
                          }).catch(() => {});
                        }}
                        aria-label={`Remove ${item.name} from shortlist`}
                        className="inline-flex items-center justify-center w-7 h-7 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:border-light-error hover:text-light-error transition-colors"
                      >
                        <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                          close
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Reviews List */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Your Submitted Reviews ({reviews.length})
          </h2>
          <Link
            href="/submit?mode=review"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              rate_review
            </span>
            Write a new review
          </Link>
        </div>

        {loading ? (
          <div className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-md text-light-on-surface-variant">
            Loading your reviews...
          </div>
        ) : reviews.length === 0 ? (
          <div className="p-gutter-xl rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-lowest flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-1">
              <h3 className="font-headline text-headline-sm text-light-on-surface">
                No reviews published from this browser yet
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant max-w-prose">
                Whenever you publish a review on Verdicta or any profile subdomain, it automatically appears here so you can track helpful votes, read company replies, edit, or remove it anytime.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/reviews"
                className="px-4 py-2 rounded border border-light-outline-variant font-label text-label-md"
              >
                Browse Directory
              </Link>
              <Link
                href="/submit?mode=review"
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
              >
                Write First Review
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-md">
            {reviewsPagination.items.map((r) => {
              const profileUrl = getReviewPublicUrl({
                slug: r.productSlug,
                websiteDomain: r.websiteDomain || undefined,
              });
              const isEditing = editingId === r.id;

              return (
                <article
                  key={r.id}
                  className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-gutter-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`${profileUrl}#${r.id}`}
                        className="font-headline text-headline-sm text-light-primary hover:underline"
                      >
                        {r.productName}
                      </a>
                      <TrustStars rating={r.rating} size="sm" />
                      <span className="font-mono text-mono-sm px-2 py-0.5 rounded bg-light-surface-container-low">
                        {r.status || 'published'}
                      </span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant">
                        Helpful: {r.helpfulCount ?? 0}
                      </span>
                    </div>
                    <div className="font-mono text-mono-sm text-light-outline">
                      {r.updatedAt ? `Edited ${r.updatedAt} · ` : ''}
                      {r.date}
                    </div>
                  </div>

                  {isEditing ? (
                    <form
                      onSubmit={(e) => handleSaveEdit(e, r.id)}
                      className="p-gutter-md rounded border border-light-primary/50 bg-light-surface-container-low flex flex-col gap-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <InteractiveStarPicker value={editRating} onChange={setEditRating} />
                        <div className="inline-flex rounded border border-light-outline-variant overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setEditRecommended((prev) => (prev === true ? null : true))}
                            className={`px-2.5 py-1 font-label text-label-sm ${
                              editRecommended === true ? 'bg-[#00B67A] text-white' : 'bg-light-surface-container-lowest'
                            }`}
                          >
                            Recommends
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditRecommended((prev) => (prev === false ? null : false))}
                            className={`px-2.5 py-1 font-label text-label-sm ${
                              editRecommended === false ? 'bg-light-error text-light-on-error' : 'bg-light-surface-container-lowest'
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
                      {r.title && (
                        <h3 className="font-headline text-title-md text-light-on-surface">
                          {r.title}
                        </h3>
                      )}
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {r.comment}
                      </p>
                      {(r.pros || r.cons) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {r.pros && (
                            <div className="p-2.5 rounded border border-[#00B67A]/30 bg-[#00B67A]/5 text-body-sm">
                              <strong className="text-[#008A5C]">+ Pros:</strong> {r.pros}
                            </div>
                          )}
                          {r.cons && (
                            <div className="p-2.5 rounded border border-light-tertiary/30 bg-light-tertiary/5 text-body-sm">
                              <strong className="text-light-tertiary">− Cons:</strong> {r.cons}
                            </div>
                          )}
                        </div>
                      )}
                      {r.replyText && (
                        <div className="mt-1 p-3 rounded border-l-4 border-light-primary bg-light-surface-container-low text-body-sm">
                          <span className="font-label text-label-md text-light-primary block">
                            Reply from {r.replyAuthor || `${r.productName} Team`}
                          </span>
                          <span>{r.replyText}</span>
                        </div>
                      )}
                    </>
                  )}

                  {!isEditing && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/60">
                      <a
                        href={`${profileUrl}#${r.id}`}
                        className="font-label text-label-sm text-light-primary hover:underline"
                      >
                        View on {r.websiteDomain || r.productSlug} profile →
                      </a>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(r)}
                          className="px-3 py-1 rounded border border-light-primary/60 text-light-primary font-label text-label-sm"
                        >
                          Edit
                        </button>
                        {confirmDeleteId === r.id ? (
                          <>
                            <button
                              type="button"
                              disabled={deletingId === r.id}
                              onClick={() => handleDelete(r.id)}
                              className="px-3 py-1 rounded bg-light-error text-light-on-error font-label text-label-sm"
                            >
                              {deletingId === r.id ? 'Deleting...' : 'Confirm Delete'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 rounded border border-light-outline-variant font-label text-label-sm"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(r.id)}
                            className="px-3 py-1 rounded border border-light-error/50 text-light-error font-label text-label-sm"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}

            <PaginationBar
              page={reviewsPagination.page}
              totalPages={reviewsPagination.totalPages}
              totalItems={reviewsPagination.totalItems}
              startIndex={reviewsPagination.startIndex}
              endIndex={reviewsPagination.endIndex}
              itemLabel="reviews"
              onPageChange={(next) => setReviewsPage(next)}
            />
          </div>
        )}
      </section>
    </div>
  );
}
