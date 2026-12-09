'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import type {
  AdminProductInput,
  AuditLogRow,
  PlatformStats,
  ProfileClaimItem,
  PublicUser,
  RateLimitRow,
  ReviewFlagRow,
  SubmissionRow,
  SubscriberRow,
} from '@/lib/d1';
import { CATEGORIES, getReviewPublicUrl, type CategorySlug, type ProductReview, type UserReview } from '@/data/reviews';
import {
  AdminProductModal,
  type ProductModalInitialValues,
} from '@/components/AdminProductModal';
import { PaginationBar } from '@/components/PaginationBar';
import { paginateItems } from '@/lib/pagination';
import { AdminRadarTab } from '@/components/AdminRadarTab';

interface AdminData {
  stats: PlatformStats;
  products: ProductReview[];
  recentReviews: (UserReview & { productSlug: string })[];
  reviewFlags: ReviewFlagRow[];
  submissions: SubmissionRow[];
  subscribers: SubscriberRow[];
  rateLimits: RateLimitRow[];
  auditLogs: AuditLogRow[];
  users?: PublicUser[];
  profileClaims?: ProfileClaimItem[];
}

type AdminTab =
  | 'overview'
  | 'radar'
  | 'products'
  | 'reviews'
  | 'claims'
  | 'users'
  | 'submissions'
  | 'subscribers'
  | 'security';

export function AdminConsoleClient() {
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [secretInput, setSecretInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [data, setData] = useState<AdminData | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [toast, setToast] = useState<string | null>(null);

  // Filters
  const [productQuery, setProductQuery] = useState('');
  const [productCatFilter, setProductCatFilter] = useState<string>('all');
  const [reviewFilter, setReviewFilter] = useState<'all' | 'published' | 'hidden' | 'flagged'>('all');
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyAuthorDraft, setReplyAuthorDraft] = useState('');
  const [replyTextDraft, setReplyTextDraft] = useState('');
  const [savingReply, setSavingReply] = useState(false);
  const [reviewQuery, setReviewQuery] = useState('');
  const [subFilter, setSubFilter] = useState<string>('all');
  const [subscriberQuery, setSubscriberQuery] = useState('');
  const [auditQuery, setAuditQuery] = useState('');
  const [tabPages, setTabPages] = useState<Record<string, number>>({});

  const getTabPage = (key: string) => tabPages[key] || 1;
  const setTabPage = (key: string, next: number) =>
    setTabPages((prev) => ({ ...prev, [key]: next }));

  // Product modal
  const [productModal, setProductModal] = useState<ProductModalInitialValues | null>(null);

  // Inline affiliate link editing in Products table
  const [editingAffiliateSlug, setEditingAffiliateSlug] = useState<string | null>(null);
  const [affiliateDraft, setAffiliateDraft] = useState('');
  const [savingAffiliateSlug, setSavingAffiliateSlug] = useState<string | null>(null);

  // One-Click Gemini AI Site Generator
  const [aiUrl, setAiUrl] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiDuplicate, setAiDuplicate] = useState<{
    message: string;
    existingReviewUrl: string;
  } | null>(null);
  const [aiSuccess, setAiSuccess] = useState<{
    name: string;
    reviewUrl: string;
    modelUsed: string;
    editorialScore: number;
  } | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const loadAdminData = useCallback(async () => {
    const res = await fetch('/api/admin/data');
    if (res.ok) {
      const json = (await res.json()) as AdminData & { ok: boolean };
      setData(json);
    }
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const res = await fetch('/api/admin/auth');
        const json = (await res.json()) as { configured: boolean; authenticated: boolean };
        setConfigured(json.configured);
        setAuthenticated(json.authenticated);
        if (json.authenticated) {
          await loadAdminData();
        }
      } catch {
        setAuthError('Unable to check authentication status.');
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [loadAdminData]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch('/api/admin/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: secretInput }),
    });
    const json = (await res.json()) as { error?: string; authenticated?: boolean };
    if (!res.ok) {
      setAuthError(json.error || 'Authentication failed.');
      return;
    }
    setSecretInput('');
    setAuthenticated(true);
    await loadAdminData();
  }

  async function handleLogout() {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    setAuthenticated(false);
    setData(null);
  }

  async function moderate(
    type:
      | 'review'
      | 'submission'
      | 'review_verify'
      | 'review_reply'
      | 'flag_dismiss'
      | 'claim_decision'
      | 'user_role',
    id: string,
    payload: {
      status?: string;
      verified?: boolean;
      replyText?: string;
      replyAuthor?: string;
      role?: string;
    }
  ) {
    const res = await fetch('/api/admin/data', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, id, ...payload }),
    });
    if (res.ok) {
      showToast('Updated successfully.');
      await loadAdminData();
    }
  }

  async function saveReply(id: string) {
    setSavingReply(true);
    try {
      await moderate('review_reply', id, {
        replyText: replyTextDraft.trim(),
        replyAuthor: replyAuthorDraft.trim(),
      });
      setReplyingId(null);
      setReplyAuthorDraft('');
      setReplyTextDraft('');
    } finally {
      setSavingReply(false);
    }
  }

  async function deleteRecord(type: 'review' | 'submission' | 'subscriber' | 'rate_limits', id?: string) {
    const qs = id ? `?type=${type}&id=${encodeURIComponent(id)}` : `?type=${type}`;
    const res = await fetch(`/api/admin/data${qs}`, { method: 'DELETE' });
    if (res.ok) {
      showToast(type === 'rate_limits' ? 'Rate limits cleared.' : 'Deleted successfully.');
      await loadAdminData();
    }
  }

  async function toggleFeatured(slug: string, currentFeatured: boolean) {
    const res = await fetch(`/api/admin/profiles/${slug}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ featured: !currentFeatured }),
    });
    if (res.ok) {
      showToast(`${slug} featured status updated.`);
      await loadAdminData();
    }
  }

  async function toggleClaimed(slug: string, currentClaimed: boolean) {
    const res = await fetch(`/api/admin/profiles/${slug}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ claimed: !currentClaimed }),
    });
    if (res.ok) {
      showToast(`${slug} claimed status updated.`);
      await loadAdminData();
    }
  }

  async function saveAffiliateLink(slug: string, nextUrl: string | null) {
    setSavingAffiliateSlug(slug);
    try {
      const res = await fetch(`/api/admin/profiles/${slug}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ affiliateUrl: nextUrl || '' }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(json.error || 'Invalid affiliate URL.');
        return;
      }
      setEditingAffiliateSlug(null);
      setAffiliateDraft('');
      showToast(
        nextUrl
          ? `Affiliate link saved for ${slug}.`
          : `Affiliate link cleared for ${slug} (using original URL).`
      );
      await loadAdminData();
    } finally {
      setSavingAffiliateSlug(null);
    }
  }

  async function deleteProduct(slug: string, name: string) {
    if (!window.confirm(`Delete "${name}" (${slug}) and all its community reviews from D1?`)) {
      return;
    }
    const res = await fetch(`/api/admin/profiles/${slug}`, { method: 'DELETE' });
    if (res.ok) {
      showToast(`Deleted ${name} from catalog.`);
      await loadAdminData();
    }
  }

  async function runDedupeProfiles() {
    const res = await fetch('/api/admin/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'dedupe_profiles' }),
    });
    const json = (await res.json()) as { removedCount?: number; removedSlugs?: string[]; error?: string };
    if (!res.ok) {
      showToast(json.error || 'Duplicate cleanup failed.');
      return;
    }
    if (json.removedCount && json.removedCount > 0) {
      showToast(`Removed ${json.removedCount} duplicate profile(s): ${(json.removedSlugs || []).join(', ')}`);
      await loadAdminData();
    } else {
      showToast('Catalog is clean — 0 duplicate profiles found.');
    }
  }

  async function runOneClickAiGenerate(options?: {
    autoSave?: boolean;
    overwrite?: boolean;
  }) {
    const autoSave = options?.autoSave !== false;
    const overwrite = options?.overwrite === true;
    if (!aiUrl.trim()) {
      setAiError('Paste a website URL first (e.g. https://figma.com or stripe.com).');
      return;
    }

    setAiLoading(true);
    setAiError(null);
    setAiDuplicate(null);
    setAiSuccess(null);

    try {
      const res = await fetch('/api/admin/ai-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: aiUrl.trim(),
          autoSave,
          overwrite,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        duplicate?: boolean;
        existingReviewUrl?: string;
        saved?: boolean;
        product?: ProductReview;
        draft?: AdminProductInput;
        reviewUrl?: string;
        modelUsed?: string;
      };

      if (res.status === 409 && json.duplicate && json.existingReviewUrl) {
        setAiDuplicate({
          message: json.error || 'A review for this website already exists.',
          existingReviewUrl: json.existingReviewUrl,
        });
        return;
      }

      if (!res.ok) {
        setAiError(json.error || 'Gemini AI site generation failed.');
        return;
      }

      if (!autoSave && json.draft) {
        setProductModal({
          mode: 'create',
          prefillAiDraft: json.draft,
        });
        showToast(`Draft generated via ${json.modelUsed || 'Gemini AI'} — review and publish.`);
        return;
      }

      if (json.product && json.reviewUrl) {
        setAiSuccess({
          name: json.product.name,
          reviewUrl: json.reviewUrl,
          modelUsed: json.modelUsed || 'gemini-3.5-flash-lite',
          editorialScore: json.product.editorialScore,
        });
        setAiUrl('');
        showToast(`Published ${json.product.name} review to D1!`);
        await loadAdminData();
      }
    } catch {
      setAiError('Network error while fetching site or calling Gemini API.');
    } finally {
      setAiLoading(false);
    }
  }

  function exportSubscribersCsv() {
    if (!data?.subscribers.length) return;
    const header = 'id,email,focus_category,created_at\n';
    const rows = data.subscribers
      .map((s) => `"${s.id}","${s.email.replace(/"/g, '""')}","${s.focus_category}","${s.created_at}"`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `verdicta-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filteredProducts = useMemo(() => {
    if (!data) return [];
    const q = productQuery.trim().toLowerCase();
    return data.products.filter((p) => {
      if (productCatFilter !== 'all' && p.category !== productCatFilter) return false;
      if (q && !`${p.name} ${p.slug} ${p.subCategory}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data, productQuery, productCatFilter]);

  const filteredReviews = useMemo(() => {
    if (!data) return [];
    const q = reviewQuery.trim().toLowerCase();
    return data.recentReviews.filter((r) => {
      const st = r.status || 'published';
      if (reviewFilter === 'flagged') {
        if ((r.flagsCount ?? 0) === 0) return false;
      } else if (reviewFilter !== 'all' && st !== reviewFilter) {
        return false;
      }
      if (q && !`${r.productSlug} ${r.author} ${r.title || ''} ${r.comment}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data, reviewFilter, reviewQuery]);

  const filteredSubmissions = useMemo(() => {
    if (!data) return [];
    return data.submissions.filter((s) => subFilter === 'all' || s.status === subFilter);
  }, [data, subFilter]);

  const filteredSubscribers = useMemo(() => {
    if (!data) return [];
    const q = subscriberQuery.trim().toLowerCase();
    return data.subscribers.filter((s) => !q || s.email.toLowerCase().includes(q));
  }, [data, subscriberQuery]);

  const filteredAudits = useMemo(() => {
    if (!data) return [];
    const q = auditQuery.trim().toLowerCase();
    return data.auditLogs.filter(
      (a) => !q || `${a.action} ${a.actor} ${a.target_id || ''}`.toLowerCase().includes(q)
    );
  }, [data, auditQuery]);

  const categoryBreakdown = useMemo(() => {
    if (!data) return [];
    return CATEGORIES.map((cat) => {
      const items = data.products.filter((p) => p.category === cat.slug);
      const avg =
        items.length > 0
          ? items.reduce((sum, i) => sum + i.editorialScore, 0) / items.length
          : 0;
      return { ...cat, count: items.length, avgEditorial: avg };
    });
  }, [data]);

  if (loading) {
    return (
      <div className="p-gutter-xl rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-sm">
        Checking session...
      </div>
    );
  }

  if (!configured) {
    return (
      <div className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm text-light-on-surface">
          Admin secret not configured yet
        </h2>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Set <code className="font-mono text-mono-sm">ADMIN_SECRET</code> in Cloudflare Worker Variables &amp; Secrets or via CLI:
        </p>
        <pre className="p-gutter-md rounded bg-light-surface-container-low font-mono text-mono-sm overflow-x-auto">
          npx wrangler secret put ADMIN_SECRET
        </pre>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <form
        onSubmit={handleLogin}
        className="max-w-md p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-gutter-md"
      >
        <h2 className="font-headline text-headline-sm text-light-on-surface">
          Editorial Sign-In
        </h2>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Protected by signed security sessions and automated rate limiting.
        </p>
        {authError && (
          <div className="p-gutter-sm rounded border border-light-error bg-light-error-container text-light-on-error-container font-body text-body-sm">
            {authError}
          </div>
        )}
        <div className="flex flex-col gap-1">
          <label htmlFor="admin-secret" className="font-label text-label-md">
            Admin Passphrase
          </label>
          <input
            id="admin-secret"
            type="password"
            required
            value={secretInput}
            onChange={(e) => setSecretInput(e.target.value)}
            placeholder="Enter ADMIN_SECRET"
            className="rounded border border-light-outline-variant bg-light-surface px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container"
        >
          Unlock Control Dashboard
        </button>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Top Status & Quick Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              verified_user
            </span>
            Authenticated · D1 Live (`verdictadb`)
          </span>
          {toast && (
            <span className="px-3 py-1 rounded bg-light-surface-container-low font-label text-label-sm text-light-primary">
              {toast}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => setProductModal({ mode: 'create' })}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              add
            </span>
            Add Profile
          </button>
          <button
            type="button"
            onClick={() => loadAdminData()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-light-outline-variant font-label text-label-md hover:border-light-primary"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              refresh
            </span>
            Refresh
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="px-3.5 py-1.5 rounded border border-light-outline-variant font-label text-label-md hover:border-light-tertiary hover:text-light-tertiary"
          >
            Sign out
          </button>
        </div>
      </div>

      {/* One-Click AI Site Review Generator (Gemini Free API) */}
      <section className="p-gutter-md lg:p-gutter-lg rounded-md border border-light-primary/40 bg-light-surface-container-lowest flex flex-col gap-gutter-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
              auto_awesome
            </span>
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              One-Click AI Site Review Generator
            </h2>
          </div>
          <span className="font-mono text-mono-sm px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container">
            Gemini Free API · Auto-Crawls Metadata &amp; Publishes to D1
          </span>
        </div>

        <p className="font-body text-body-sm text-light-on-surface-variant">
          Enter any business, website, or profile URL. Verdicta fetches live page metadata + pricing, generates editorial ratings, benchmarks, pros/cons, and FAQs with Gemini AI, and publishes it to its wildcard review subdomain immediately.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runOneClickAiGenerate({ autoSave: true });
          }}
          className="flex flex-col sm:flex-row gap-gutter-sm"
        >
          <input
            type="text"
            value={aiUrl}
            onChange={(e) => setAiUrl(e.target.value)}
            placeholder="https://figma.com or stripe.com"
            disabled={aiLoading}
            className="flex-1 rounded border border-light-outline-variant bg-light-surface px-3.5 py-2 text-body-md font-mono text-light-on-surface disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={aiLoading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-60 shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {aiLoading ? 'hourglass_top' : 'bolt'}
            </span>
            {aiLoading ? 'Analyzing & Publishing...' : 'Add Site Review with AI'}
          </button>
          <button
            type="button"
            disabled={aiLoading}
            onClick={() => runOneClickAiGenerate({ autoSave: false })}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded border border-light-outline-variant font-label text-label-md hover:border-light-primary disabled:opacity-60 shrink-0"
          >
            Preview &amp; Edit Draft
          </button>
        </form>

        {aiError && (
          <div className="p-gutter-sm rounded border border-light-error bg-light-error-container text-light-on-error-container font-body text-body-sm">
            {aiError}
          </div>
        )}

        {aiDuplicate && (
          <div className="p-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-low flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-light-on-surface">
              {aiDuplicate.message}{' '}
              <a
                href={aiDuplicate.existingReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-light-primary font-label underline"
              >
                Open existing review ↗
              </a>
            </span>
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => runOneClickAiGenerate({ autoSave: true, overwrite: true })}
              className="px-3 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-sm disabled:opacity-60"
            >
              Re-generate &amp; Update Existing
            </button>
          </div>
        )}

        {aiSuccess && (
          <div className="p-gutter-sm rounded border border-light-secondary bg-light-secondary-container/40 text-light-on-secondary-container flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm">
              <strong>{aiSuccess.name}</strong> ({aiSuccess.editorialScore.toFixed(1)}/10) generated via{' '}
              <code>{aiSuccess.modelUsed}</code> and published live.
            </span>
            <a
              href={aiSuccess.reviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-label text-label-md text-light-primary hover:underline"
            >
              View Live Review ({aiSuccess.reviewUrl.replace(/^https:\/\//, '')}) ↗
            </a>
          </div>
        )}
      </section>

      {data && (
        <>
          {/* KPI Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-md">
            {[
              { label: 'Profiles', value: data.stats.productsCount, tab: 'products' as AdminTab },
              { label: 'User Reviews', value: data.stats.userReviewsCount, tab: 'reviews' as AdminTab },
              { label: 'Submissions', value: data.stats.submissionsCount, tab: 'submissions' as AdminTab },
              { label: 'Subscribers', value: data.stats.subscribersCount, tab: 'subscribers' as AdminTab },
              { label: 'Helpful Votes', value: data.stats.helpfulVotesCount, tab: 'reviews' as AdminTab },
              { label: 'Rate Limit Keys', value: data.stats.rateLimitsCount, tab: 'security' as AdminTab },
            ].map((stat) => (
              <button
                key={stat.label}
                type="button"
                onClick={() => setActiveTab(stat.tab)}
                className="text-left p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary transition-colors flex flex-col gap-1"
              >
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  {stat.label}
                </span>
                <span className="font-mono text-mono-lg text-light-primary tabular-nums">
                  {stat.value}
                </span>
              </button>
            ))}
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap gap-gutter-md border-b border-light-outline-variant overflow-x-auto">
            {(
              [
                { id: 'overview', label: 'Overview' },
                { id: 'radar', label: 'Radar (Trends AI)' },
                { id: 'products', label: `Profiles (${data.products.length})` },
                { id: 'reviews', label: `Reviews (${data.recentReviews.length})` },
                { id: 'claims', label: `Claims (${(data.profileClaims || []).length})` },
                { id: 'users', label: `Users (${(data.users || []).length})` },
                { id: 'submissions', label: `Submissions (${data.submissions.length})` },
                { id: 'subscribers', label: `Subscribers (${data.subscribers.length})` },
                { id: 'security', label: 'Security & Audit' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`pb-2.5 border-b-2 font-label text-label-lg whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'border-light-primary text-light-primary'
                    : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB: GOOGLE TRENDS RADAR */}
          {activeTab === 'radar' && (
            <AdminRadarTab
              onProductAdded={loadAdminData}
              onOpenDraft={(draft) =>
                setProductModal({
                  mode: 'create',
                  prefillAiDraft: draft,
                })
              }
              onToast={showToast}
            />
          )}

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
              <div className="lg:col-span-7 p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-gutter-md">
                <h2 className="font-headline text-headline-sm">Catalog &amp; Score Breakdown by Category</h2>
                <div className="flex flex-col gap-gutter-md">
                  {categoryBreakdown.map((c) => (
                    <div key={c.slug} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="font-label text-label-md">{c.name}</span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          {c.count} live reviews · Avg {c.avgEditorial.toFixed(1)} / 10
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-light-surface-container overflow-hidden">
                        <div
                          className="h-full rounded-full bg-light-primary"
                          style={{ width: `${Math.min(100, Math.round((c.avgEditorial / 10) * 100))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-gutter-md">
                <h2 className="font-headline text-headline-sm">SEO &amp; System Endpoints</h2>
                <div className="flex flex-col gap-2">
                  {[
                    { label: 'D1 Health Check', href: '/api/health' },
                    { label: 'Public Profiles JSON API', href: '/api/profiles' },
                    { label: 'XML Sitemap', href: '/sitemap.xml' },
                    { label: 'RSS 2.0 Feed', href: '/rss.xml' },
                    { label: 'AI Search Index (llms.txt)', href: '/llms.txt' },
                  ].map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between px-3 py-2 rounded border border-light-outline-variant hover:border-light-primary transition-colors"
                    >
                      <span className="font-label text-label-md">{item.label}</span>
                      <span className="font-mono text-mono-sm text-light-primary">{item.href}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PRODUCTS MANAGEMENT */}
          {activeTab === 'products' && (
            <div className="flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <input
                    type="search"
                    value={productQuery}
                    onChange={(e) => setProductQuery(e.target.value)}
                    placeholder="Search profiles..."
                    className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 text-body-sm"
                  />
                  <select
                    value={productCatFilter}
                    onChange={(e) => setProductCatFilter(e.target.value)}
                    className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 text-body-sm"
                  >
                    <option value="all">All categories</option>
                    {CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={runDedupeProfiles}
                    className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary font-label text-label-sm"
                  >
                    Clean Up Duplicates
                  </button>
                  <button
                    type="button"
                    onClick={() => setProductModal({ mode: 'create' })}
                    className="px-3.5 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-md"
                  >
                    + New Profile Review
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
                <table className="w-full min-w-[720px] text-left border-collapse">
                  <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                    <tr>
                      <th className="px-4 py-3 font-label text-label-sm">Profile</th>
                      <th className="px-4 py-3 font-label text-label-sm">Category</th>
                      <th className="px-4 py-3 font-label text-label-sm">Editorial</th>
                      <th className="px-4 py-3 font-label text-label-sm">User Rating</th>
                      <th className="px-4 py-3 font-label text-label-sm">Affiliate Link</th>
                      <th className="px-4 py-3 font-label text-label-sm">Featured</th>
                      <th className="px-4 py-3 font-label text-label-sm text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {paginateItems(filteredProducts, getTabPage('products'), 12).items.map((p) => (
                      <tr key={p.slug} className="hover:bg-light-surface-container-low/40">
                        <td className="px-4 py-3">
                          <div className="flex flex-col">
                            <Link href={getReviewPublicUrl(p)} target="_blank" className="font-label text-label-lg text-light-primary hover:underline">
                              {p.name}
                            </Link>
                            <span className="font-mono text-mono-sm text-light-on-surface-variant">
                              /{p.slug} · {p.startingPrice}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-body text-body-sm">{p.categoryLabel}</td>
                        <td className="px-4 py-3 font-mono text-mono-md text-light-primary tabular-nums">
                          {p.editorialScore.toFixed(1)}
                        </td>
                        <td className="px-4 py-3 font-mono text-mono-sm text-light-secondary tabular-nums">
                          {p.userRating.toFixed(1)} ★ ({p.userReviewCount})
                        </td>
                        <td className="px-4 py-3 max-w-[260px]">
                          {editingAffiliateSlug === p.slug ? (
                            <div className="flex flex-col gap-1.5">
                              <input
                                type="url"
                                value={affiliateDraft}
                                onChange={(e) => setAffiliateDraft(e.target.value)}
                                placeholder="https://partner.link/?ref=..."
                                className="w-full rounded border border-light-outline-variant bg-light-surface px-2 py-1 text-mono-sm font-mono"
                              />
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  disabled={savingAffiliateSlug === p.slug}
                                  onClick={() => saveAffiliateLink(p.slug, affiliateDraft.trim())}
                                  className="px-2 py-0.5 rounded bg-light-primary text-light-on-primary font-label text-label-sm disabled:opacity-50"
                                >
                                  Save
                                </button>
                                {p.affiliateUrl && (
                                  <button
                                    type="button"
                                    disabled={savingAffiliateSlug === p.slug}
                                    onClick={() => saveAffiliateLink(p.slug, null)}
                                    className="px-2 py-0.5 rounded border border-light-error text-light-error font-label text-label-sm disabled:opacity-50"
                                  >
                                    Clear
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingAffiliateSlug(null);
                                    setAffiliateDraft('');
                                  }}
                                  className="px-2 py-0.5 rounded border border-light-outline-variant font-label text-label-sm"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col gap-1">
                              {p.affiliateUrl ? (
                                <a
                                  href={p.affiliateUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={p.affiliateUrl}
                                  className="font-mono text-mono-sm text-light-primary truncate hover:underline"
                                >
                                  Affiliate: {p.affiliateUrl}
                                </a>
                              ) : (
                                <span
                                  title={p.websiteUrl}
                                  className="font-mono text-mono-sm text-light-on-surface-variant truncate"
                                >
                                  Original: {p.websiteUrl}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAffiliateSlug(p.slug);
                                  setAffiliateDraft(p.affiliateUrl || '');
                                }}
                                className="self-start font-label text-label-sm text-light-primary hover:underline"
                              >
                                {p.affiliateUrl ? 'Edit Affiliate' : '+ Set Affiliate'}
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleFeatured(p.slug, Boolean(p.featured))}
                              className={`px-2.5 py-0.5 rounded-full font-label text-label-sm border ${
                                p.featured
                                  ? 'bg-light-secondary-container text-light-on-secondary-container border-light-secondary'
                                  : 'border-light-outline-variant text-light-on-surface-variant'
                              }`}
                            >
                              {p.featured ? 'Featured' : 'Standard'}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleClaimed(p.slug, Boolean(p.claimed))}
                              className={`px-2.5 py-0.5 rounded-full font-label text-label-sm border ${
                                p.claimed
                                  ? 'bg-[#00b67a]/15 text-[#007a52] border-[#00b67a]'
                                  : 'border-light-outline-variant text-light-on-surface-variant'
                              }`}
                            >
                              {p.claimed ? 'Claimed' : 'Unclaimed'}
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setProductModal({ mode: 'edit', product: p })}
                              className="px-2.5 py-1 rounded border border-light-outline-variant font-label text-label-sm hover:border-light-primary"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteProduct(p.slug, p.name)}
                              className="px-2.5 py-1 rounded border border-light-error text-light-error font-label text-label-sm hover:bg-light-error-container"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {(() => {
                const pg = paginateItems(filteredProducts, getTabPage('products'), 12);
                return (
                  <PaginationBar
                    page={pg.page}
                    totalPages={pg.totalPages}
                    totalItems={pg.totalItems}
                    startIndex={pg.startIndex}
                    endIndex={pg.endIndex}
                    itemLabel="products"
                    onPageChange={(next) => setTabPage('products', next)}
                  />
                );
              })()}
            </div>
          )}

          {/* TAB 3: USER REVIEWS MODERATION */}
          {activeTab === 'reviews' && (
            <div className="flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <input
                  type="search"
                  value={reviewQuery}
                  onChange={(e) => setReviewQuery(e.target.value)}
                  placeholder="Search reviews or author..."
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 text-body-sm"
                />
                {(['all', 'published', 'hidden', 'flagged'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setReviewFilter(st)}
                    className={`px-3 py-1 rounded-full border font-label text-label-sm capitalize ${
                      reviewFilter === st
                        ? 'bg-light-primary text-light-on-primary border-light-primary'
                        : 'border-light-outline-variant text-light-on-surface-variant'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {paginateItems(filteredReviews, getTabPage('reviews'), 12).items.map((r) => {
                const openFlags = (data.reviewFlags || []).filter(
                  (f) => f.review_id === r.id && f.status === 'open'
                );
                const isReplying = replyingId === r.id;
                return (
                  <div
                    key={r.id}
                    className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-3"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-gutter-md">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={getReviewPublicUrl(data.products.find((p) => p.slug === r.productSlug) || { slug: r.productSlug })} className="font-label text-label-lg text-light-primary hover:underline">
                            {r.productSlug}
                          </Link>
                          <span className="font-mono text-mono-sm text-light-secondary">{r.rating.toFixed(1)} ★</span>
                          <span className="font-mono text-mono-sm px-2 py-0.5 rounded bg-light-surface-container-low">
                            {r.status || 'published'}
                          </span>
                          <span className="font-mono text-mono-sm text-light-on-surface-variant">
                            Helpful: {r.helpfulCount ?? 0}
                          </span>
                          {(r.flagsCount ?? 0) > 0 && (
                            <span className="font-mono text-mono-sm px-2 py-0.5 rounded bg-light-error-container text-light-on-error-container">
                              Flagged ({r.flagsCount})
                            </span>
                          )}
                        </div>
                        {r.title && (
                          <p className="font-headline text-title-sm font-semibold text-light-on-surface">
                            {r.title}
                          </p>
                        )}
                        <p className="font-body text-body-sm text-light-on-surface">
                          <strong>{r.author}</strong> ({r.role}): {r.comment}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 font-mono text-mono-sm text-light-outline">
                          <span>Posted: {r.date}</span>
                          {r.experienceDate && <span>Experience: {r.experienceDate}</span>}
                        </div>

                        {openFlags.length > 0 && (
                          <div className="mt-1 p-2.5 rounded border border-light-error/40 bg-light-error-container/20 text-body-sm flex flex-col gap-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-label text-label-sm text-light-error">
                                Open User Flags ({openFlags.length})
                              </span>
                              <button
                                type="button"
                                onClick={() => moderate('flag_dismiss', r.id, {})}
                                className="px-2 py-0.5 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-sm hover:border-light-primary"
                              >
                                Dismiss Flags
                              </button>
                            </div>
                            <ul className="list-disc pl-4 text-label-sm text-light-on-surface-variant space-y-0.5">
                              {openFlags.map((f) => (
                                <li key={f.id}>
                                  <strong className="capitalize">{f.reason}</strong>
                                  {f.details ? ` — ${f.details}` : ''} ({f.created_at.slice(0, 10)})
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {r.replyText && (
                          <div className="mt-1 pl-3 border-l-2 border-[#00b67a] text-body-sm">
                            <p className="font-label text-label-sm text-[#007a52]">
                              Reply from {r.replyAuthor || 'Official Team'} ({r.replyDate || 'published'})
                            </p>
                            <p className="text-light-on-surface-variant">{r.replyText}</p>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (isReplying) {
                              setReplyingId(null);
                            } else {
                              setReplyingId(r.id);
                              setReplyAuthorDraft(r.replyAuthor || `${r.productSlug} Team`);
                              setReplyTextDraft(r.replyText || '');
                            }
                          }}
                          className="px-2.5 py-1 rounded border border-light-primary text-light-primary font-label text-label-sm"
                        >
                          {r.replyText ? 'Edit Reply' : 'Reply'}
                        </button>
                        <button
                          type="button"
                          onClick={() => moderate('review_verify', r.id, { verified: !r.verified })}
                          className="px-2.5 py-1 rounded border border-light-outline-variant font-label text-label-sm"
                        >
                          {r.verified ? 'Unverify' : 'Verify'}
                        </button>
                        <button
                          type="button"
                          onClick={() => moderate('review', r.id, { status: 'published' })}
                          className="px-2.5 py-1 rounded border border-light-secondary text-light-secondary font-label text-label-sm"
                        >
                          Publish
                        </button>
                        <button
                          type="button"
                          onClick={() => moderate('review', r.id, { status: 'hidden' })}
                          className="px-2.5 py-1 rounded border border-light-tertiary text-light-tertiary font-label text-label-sm"
                        >
                          Hide
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteRecord('review', r.id)}
                          className="px-2.5 py-1 rounded border border-light-error text-light-error font-label text-label-sm"
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    {isReplying && (
                      <div className="pt-3 border-t border-light-outline-variant/60 flex flex-col gap-2">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={replyAuthorDraft}
                            onChange={(e) => setReplyAuthorDraft(e.target.value)}
                            placeholder="Reply Author (e.g. Linear Support)"
                            className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 text-body-sm"
                          />
                          <input
                            type="text"
                            value={replyTextDraft}
                            onChange={(e) => setReplyTextDraft(e.target.value)}
                            placeholder="Official public response (leave empty & save to clear)"
                            className="md:col-span-2 rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 text-body-sm"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={savingReply}
                            onClick={() => saveReply(r.id)}
                            className="px-3 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-sm disabled:opacity-60"
                          >
                            {savingReply ? 'Saving...' : 'Save Reply'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setReplyingId(null)}
                            className="px-3 py-1 rounded border border-light-outline-variant font-label text-label-sm"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {(() => {
                const pg = paginateItems(filteredReviews, getTabPage('reviews'), 12);
                return (
                  <PaginationBar
                    page={pg.page}
                    totalPages={pg.totalPages}
                    totalItems={pg.totalItems}
                    startIndex={pg.startIndex}
                    endIndex={pg.endIndex}
                    itemLabel="reviews"
                    onPageChange={(next) => setTabPage('reviews', next)}
                  />
                );
              })()}
            </div>
          )}

          {/* TAB: PROFILE CLAIMS QUEUE */}
          {activeTab === 'claims' && (
            <div className="flex flex-col gap-gutter-sm">
              {(data.profileClaims || []).length === 0 ? (
                <div className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-sm text-light-on-surface-variant">
                  No profile claims submitted yet.
                </div>
              ) : (
                <>
                  {paginateItems(data.profileClaims || [], getTabPage('claims'), 10).items.map((c) => (
                  <div
                    key={c.id}
                    className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col md:flex-row md:items-center justify-between gap-gutter-md"
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-headline text-title-sm">{c.productName}</span>
                        <span className="font-mono text-mono-sm text-light-primary">{c.websiteDomain}</span>
                        <span
                          className={`font-mono text-mono-sm px-2 py-0.5 rounded uppercase ${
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
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Claimant: <strong>{c.userName}</strong> ({c.workEmail} · {c.companyRole}) · Method: <code>{c.verificationMethod}</code>
                      </p>
                      <span className="font-mono text-[11px] text-light-outline">
                        Token: {c.verificationToken} {c.notes ? `· Notes: ${c.notes}` : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => moderate('claim_decision', c.id, { status: 'approved' })}
                        className="px-3 py-1.5 rounded bg-[#00B67A] text-white font-label text-label-sm"
                      >
                        Approve Claim
                      </button>
                      <button
                        type="button"
                        onClick={() => moderate('claim_decision', c.id, { status: 'rejected' })}
                        className="px-3 py-1.5 rounded border border-light-error text-light-error font-label text-label-sm"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
                  {(() => {
                    const pg = paginateItems(data.profileClaims || [], getTabPage('claims'), 10);
                    return (
                      <PaginationBar
                        page={pg.page}
                        totalPages={pg.totalPages}
                        totalItems={pg.totalItems}
                        startIndex={pg.startIndex}
                        endIndex={pg.endIndex}
                        itemLabel="claims"
                        onPageChange={(next) => setTabPage('claims', next)}
                      />
                    );
                  })()}
                </>
              )}
            </div>
          )}

          {/* TAB: REGISTERED USERS & RBAC ROLES */}
          {activeTab === 'users' && (
            <div className="flex flex-col gap-gutter-sm">
              <div className="overflow-x-auto rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                    <tr>
                      <th className="px-4 py-2.5 font-label text-label-sm">Name / Title</th>
                      <th className="px-4 py-2.5 font-label text-label-sm">Email</th>
                      <th className="px-4 py-2.5 font-label text-label-sm">Email Status</th>
                      <th className="px-4 py-2.5 font-label text-label-sm">RBAC Role</th>
                      <th className="px-4 py-2.5 font-label text-label-sm">Status</th>
                      <th className="px-4 py-2.5 font-label text-label-sm text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {(data.users || []).length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-4 font-body text-body-sm text-light-on-surface-variant">
                          No registered users yet.
                        </td>
                      </tr>
                    ) : (
                      paginateItems(data.users || [], getTabPage('users'), 15).items.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-2.5">
                          <div className="font-label text-label-md">{u.name}</div>
                          <div className="font-body text-body-sm text-light-on-surface-variant">
                            {u.roleTitle || '—'}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-mono-sm">{u.email}</td>
                        <td className="px-4 py-2.5">
                          {u.emailVerified !== false ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ECFDF5] border border-emerald-200 text-[#047857] font-label text-label-sm">
                              Confirmed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-label text-label-sm">
                              Unconfirmed
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="px-2 py-0.5 rounded bg-light-primary/12 text-light-primary font-mono text-mono-sm uppercase">
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-mono-sm">{u.status}</td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {(['user', 'owner', 'admin'] as const).map((r) => (
                              <button
                                key={r}
                                type="button"
                                disabled={u.role === r}
                                onClick={() => moderate('user_role', u.id, { role: r })}
                                className={`px-2 py-0.5 rounded border font-label text-label-sm uppercase ${
                                  u.role === r
                                    ? 'bg-light-primary text-light-on-primary border-light-primary'
                                    : 'border-light-outline-variant hover:border-light-primary'
                                }`}
                              >
                                {r}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                moderate('user_role', u.id, {
                                  status: u.status === 'active' ? 'suspended' : 'active',
                                })
                              }
                              className="px-2 py-0.5 rounded border border-light-error text-light-error font-label text-label-sm"
                            >
                              {u.status === 'active' ? 'Suspend' : 'Activate'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                  </tbody>
                </table>
              </div>
              {(() => {
                const pg = paginateItems(data.users || [], getTabPage('users'), 15);
                return (
                  <PaginationBar
                    page={pg.page}
                    totalPages={pg.totalPages}
                    totalItems={pg.totalItems}
                    startIndex={pg.startIndex}
                    endIndex={pg.endIndex}
                    itemLabel="users"
                    onPageChange={(next) => setTabPage('users', next)}
                  />
                );
              })()}
            </div>
          )}

          {/* TAB 4: SUBMISSIONS QUEUE */}
          {activeTab === 'submissions' && (
            <div className="flex flex-col gap-gutter-md">
              <div className="flex flex-wrap gap-2">
                {['all', 'queued', 'in_review', 'published', 'rejected'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setSubFilter(st)}
                    className={`px-3 py-1 rounded-full border font-label text-label-sm ${
                      subFilter === st
                        ? 'bg-light-primary text-light-on-primary border-light-primary'
                        : 'border-light-outline-variant text-light-on-surface-variant'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {filteredSubmissions.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No submissions in this status.
                </p>
              ) : (
                <>
                  {paginateItems(filteredSubmissions, getTabPage('submissions'), 12).items.map((s) => (
                  <div
                    key={s.id}
                    className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col md:flex-row md:items-center justify-between gap-gutter-md"
                  >
                    <div className="flex flex-col gap-1">
                      <span className="font-headline text-headline-sm">{s.product_name}</span>
                      <span className="font-mono text-mono-sm text-light-primary">{s.website_url}</span>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {s.category} · Status: <strong>{s.status}</strong> {s.notes ? `— ${s.notes}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setProductModal({
                            mode: 'create',
                            prefillSubmission: {
                              name: s.product_name,
                              websiteUrl: s.website_url,
                              category: (CATEGORIES.some((c) => c.slug === s.category)
                                ? s.category
                                : 'electronics-technology') as CategorySlug,
                              notes: s.notes || '',
                            },
                          })
                        }
                        className="px-3 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
                      >
                        Promote to Profile
                      </button>
                      {(['queued', 'in_review', 'published', 'rejected'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => moderate('submission', s.id, { status: st })}
                          className="px-2.5 py-1 rounded border border-light-outline-variant font-label text-label-sm hover:border-light-primary"
                        >
                          {st}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => deleteRecord('submission', s.id)}
                        className="px-2.5 py-1 rounded border border-light-error text-light-error font-label text-label-sm"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
                  {(() => {
                    const pg = paginateItems(filteredSubmissions, getTabPage('submissions'), 12);
                    return (
                      <PaginationBar
                        page={pg.page}
                        totalPages={pg.totalPages}
                        totalItems={pg.totalItems}
                        startIndex={pg.startIndex}
                        endIndex={pg.endIndex}
                        itemLabel="submissions"
                        onPageChange={(next) => setTabPage('submissions', next)}
                      />
                    );
                  })()}
                </>
              )}
            </div>
          )}

          {/* TAB 5: NEWSLETTER SUBSCRIBERS */}
          {activeTab === 'subscribers' && (
            <div className="flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <input
                  type="search"
                  value={subscriberQuery}
                  onChange={(e) => setSubscriberQuery(e.target.value)}
                  placeholder="Search subscriber email..."
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 text-body-sm"
                />
                <button
                  type="button"
                  disabled={!data.subscribers.length}
                  onClick={exportSubscribersCsv}
                  className="px-3.5 py-1.5 rounded border border-light-primary text-light-primary font-label text-label-md disabled:opacity-50"
                >
                  Export CSV ({data.subscribers.length})
                </button>
              </div>

              <div className="overflow-x-auto rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                    <tr>
                      <th className="px-4 py-2.5 font-label text-label-sm">Email</th>
                      <th className="px-4 py-2.5 font-label text-label-sm">Focus</th>
                      <th className="px-4 py-2.5 font-label text-label-sm">Subscribed At</th>
                      <th className="px-4 py-2.5 font-label text-label-sm text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {filteredSubscribers.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-4 font-body text-body-sm text-light-on-surface-variant">
                          No subscribers found.
                        </td>
                      </tr>
                    ) : (
                      paginateItems(filteredSubscribers, getTabPage('subscribers'), 20).items.map((sub) => (
                        <tr key={sub.id}>
                          <td className="px-4 py-2.5 font-mono text-mono-sm">{sub.email}</td>
                          <td className="px-4 py-2.5 font-body text-body-sm">{sub.focus_category}</td>
                          <td className="px-4 py-2.5 font-mono text-mono-sm text-light-on-surface-variant">
                            {sub.created_at}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => deleteRecord('subscriber', sub.id)}
                              className="px-2.5 py-1 rounded border border-light-error text-light-error font-label text-label-sm"
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {(() => {
                const pg = paginateItems(filteredSubscribers, getTabPage('subscribers'), 20);
                return (
                  <PaginationBar
                    page={pg.page}
                    totalPages={pg.totalPages}
                    totalItems={pg.totalItems}
                    startIndex={pg.startIndex}
                    endIndex={pg.endIndex}
                    itemLabel="subscribers"
                    onPageChange={(next) => setTabPage('subscribers', next)}
                  />
                );
              })()}
            </div>
          )}

          {/* TAB 6: SECURITY, RATE LIMITS & AUDIT LOG */}
          {activeTab === 'security' && (
            <div className="flex flex-col gap-gutter-lg">
              <div className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-wrap items-center justify-between gap-gutter-md">
                <div>
                  <h2 className="font-headline text-headline-sm">D1 Rate Limit Buckets ({data.rateLimits.length})</h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    IPs are anonymized via SHA-256 before persistence. Clear buckets if testing limits.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteRecord('rate_limits')}
                  className="px-3.5 py-1.5 rounded border border-light-tertiary text-light-tertiary font-label text-label-md"
                >
                  Clear All Rate Limits
                </button>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <h2 className="font-headline text-headline-sm">Security &amp; Editorial Audit Log</h2>
                  <input
                    type="search"
                    value={auditQuery}
                    onChange={(e) => setAuditQuery(e.target.value)}
                    placeholder="Filter audit actions..."
                    className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 text-body-sm"
                  />
                </div>

                <div className="overflow-x-auto rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                      <tr>
                        <th className="px-3 py-2 font-label text-label-sm">Time</th>
                        <th className="px-3 py-2 font-label text-label-sm">Action</th>
                        <th className="px-3 py-2 font-label text-label-sm">Actor</th>
                        <th className="px-3 py-2 font-label text-label-sm">Target</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant">
                      {filteredAudits.map((log) => (
                        <tr key={log.id}>
                          <td className="px-3 py-2 font-mono text-mono-sm text-light-on-surface-variant">
                            {log.created_at}
                          </td>
                          <td className="px-3 py-2 font-mono text-mono-sm text-light-primary">{log.action}</td>
                          <td className="px-3 py-2 font-body text-body-sm">{log.actor}</td>
                          <td className="px-3 py-2 font-mono text-mono-sm">{log.target_id || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {productModal && data && (
        <AdminProductModal
          initial={productModal}
          allSlugs={data.products.map((p) => p.slug)}
          onClose={() => setProductModal(null)}
          onSaved={async () => {
            showToast('Profile review published.');
            await loadAdminData();
          }}
        />
      )}
    </div>
  );
}
