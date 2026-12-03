'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import type { AuditLogRow, PlatformStats, SubmissionRow } from '@/lib/d1';
import type { UserReview } from '@/data/reviews';

interface AdminData {
  stats: PlatformStats;
  recentReviews: (UserReview & { productSlug: string })[];
  submissions: SubmissionRow[];
  auditLogs: AuditLogRow[];
}

export function AdminConsoleClient() {
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [secretInput, setSecretInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [data, setData] = useState<AdminData | null>(null);
  const [activeSection, setActiveSection] = useState<'reviews' | 'submissions' | 'audit'>('reviews');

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

  async function moderate(type: 'review' | 'submission', id: string, status: string) {
    const res = await fetch('/api/admin/data', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, id, status }),
    });
    if (res.ok) {
      await loadAdminData();
    }
  }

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
          To enable the Editorial Moderation Console securely on Cloudflare Workers, set an <code className="font-mono text-mono-sm">ADMIN_SECRET</code> (at least 12 characters) as a Cloudflare Worker secret:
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
        className="max-w-md p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-md"
      >
        <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
          Editorial Sign-In
        </h2>
        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Protected by HMAC-SHA256 HttpOnly sessions and D1 rate limiting.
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
            className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container"
        >
          Unlock Moderation Console
        </button>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-xl">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            verified_user
          </span>
          Authenticated Editorial Session
        </span>
        <button
          type="button"
          onClick={handleLogout}
          className="px-3.5 py-1.5 rounded border border-light-outline-variant font-label text-label-md hover:border-light-primary"
        >
          Sign out
        </button>
      </div>

      {data && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-gutter-md">
            {[
              { label: 'Products', value: data.stats.productsCount },
              { label: 'User Reviews', value: data.stats.userReviewsCount },
              { label: 'Submissions', value: data.stats.submissionsCount },
              { label: 'Subscribers', value: data.stats.subscribersCount },
              { label: 'Helpful Votes', value: data.stats.helpfulVotesCount },
            ].map((stat) => (
              <div
                key={stat.label}
                className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-1"
              >
                <span className="font-label text-label-sm text-light-on-surface-variant">{stat.label}</span>
                <span className="font-mono text-mono-lg text-light-primary dark:text-dark-primary tabular-nums">
                  {stat.value}
                </span>
              </div>
            ))}
          </div>

          <div className="flex gap-gutter-md border-b border-light-outline-variant">
            {(['reviews', 'submissions', 'audit'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveSection(tab)}
                className={`pb-2.5 border-b-2 font-label text-label-lg capitalize ${
                  activeSection === tab
                    ? 'border-light-primary text-light-primary'
                    : 'border-transparent text-light-on-surface-variant'
                }`}
              >
                {tab === 'audit' ? 'Security Audit Log' : tab}
              </button>
            ))}
          </div>

          {activeSection === 'reviews' && (
            <div className="flex flex-col gap-gutter-md">
              {data.recentReviews.map((r) => (
                <div
                  key={r.id}
                  className="p-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col md:flex-row md:items-center justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/reviews/${r.productSlug}`} className="font-label text-label-lg text-light-primary hover:underline">
                        {r.productSlug}
                      </Link>
                      <span className="font-mono text-mono-sm text-light-secondary">{r.rating.toFixed(1)} ★</span>
                      <span className="font-mono text-mono-sm px-2 py-0.5 rounded bg-light-surface-container-low">
                        {r.status || 'published'}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface">
                      <strong>{r.author}</strong> ({r.role}): {r.comment}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => moderate('review', r.id, 'published')}
                      className="px-3 py-1 rounded border border-light-secondary text-light-secondary font-label text-label-sm"
                    >
                      Publish
                    </button>
                    <button
                      type="button"
                      onClick={() => moderate('review', r.id, 'hidden')}
                      className="px-3 py-1 rounded border border-light-tertiary text-light-tertiary font-label text-label-sm"
                    >
                      Hide
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeSection === 'submissions' && (
            <div className="flex flex-col gap-gutter-md">
              {data.submissions.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">No product nominations queued yet.</p>
              ) : (
                data.submissions.map((s) => (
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
                      {(['queued', 'in_review', 'published', 'rejected'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => moderate('submission', s.id, st)}
                          className="px-2.5 py-1 rounded border border-light-outline-variant font-label text-label-sm hover:border-light-primary"
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeSection === 'audit' && (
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
                  {data.auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-3 py-2 font-mono text-mono-sm text-light-on-surface-variant">{log.created_at}</td>
                      <td className="px-3 py-2 font-mono text-mono-sm text-light-primary">{log.action}</td>
                      <td className="px-3 py-2 font-body text-body-sm">{log.actor}</td>
                      <td className="px-3 py-2 font-mono text-mono-sm">{log.target_id || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
