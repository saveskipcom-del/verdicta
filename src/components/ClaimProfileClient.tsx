'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getReviewPublicUrl, PRODUCT_REVIEWS, type ProductReview } from '@/data/reviews';
import type { ProfileClaimItem, PublicUser } from '@/lib/d1';

interface ClaimProfileClientProps {
  initialProductSlug?: string;
  products?: ProductReview[];
}

export function ClaimProfileClient({ initialProductSlug, products }: ClaimProfileClientProps) {
  const catalog = products && products.length > 0 ? products : PRODUCT_REVIEWS;
  const matchedInitial =
    initialProductSlug && catalog.some((p) => p.slug === initialProductSlug)
      ? initialProductSlug
      : catalog[0]?.slug || 'linear';

  const [productSlug, setProductSlug] = useState(matchedInitial);
  const [workEmail, setWorkEmail] = useState('');
  const [companyRole, setCompanyRole] = useState('');
  const [verificationMethod, setVerificationMethod] = useState<'dns' | 'editorial'>('dns');
  const [notes, setNotes] = useState('');

  const [loadingAuth, setLoadingAuth] = useState(true);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [claims, setClaims] = useState<ProfileClaimItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedProduct = catalog.find((p) => p.slug === productSlug) || catalog[0];

  async function loadClaimsAndAuth() {
    setLoadingAuth(true);
    try {
      const [meRes, claimsRes] = await Promise.all([
        fetch('/api/auth/me', { cache: 'no-store' }),
        fetch('/api/claims', { cache: 'no-store' }),
      ]);
      const me = (meRes.ok ? await meRes.json() : null) as {
        authenticated?: boolean;
        user?: PublicUser | null;
      } | null;
      const claimsJson = (claimsRes.ok ? await claimsRes.json() : null) as {
        claims?: ProfileClaimItem[];
      } | null;

      if (me?.authenticated && me.user) {
        setUser(me.user);
        setWorkEmail((prev) => prev || me.user?.email || '');
        setCompanyRole((prev) => prev || me.user?.roleTitle || '');
      } else {
        setUser(null);
      }
      if (claimsJson?.claims) {
        setClaims(claimsJson.claims);
      }
    } catch {
      // ignore network error
    } finally {
      setLoadingAuth(false);
    }
  }

  useEffect(() => {
    void loadClaimsAndAuth();
  }, []);

  const emailDomain = workEmail.includes('@') ? workEmail.split('@')[1]?.toLowerCase() || '' : '';
  const targetDomain = (selectedProduct?.websiteDomain || '').toLowerCase();
  const domainMatches = Boolean(
    emailDomain &&
      targetDomain &&
      (emailDomain === targetDomain || emailDomain.endsWith(`.${targetDomain}`))
  );

  async function handleSubmitClaim(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch('/api/claims', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productSlug,
          workEmail: workEmail.trim(),
          companyRole: companyRole.trim(),
          verificationMethod,
          notes: notes.trim(),
        }),
      });
      const data = (await res.json()) as { error?: string; claim?: ProfileClaimItem };
      if (!res.ok || !data.claim) {
        setError(data.error || 'Could not submit profile claim.');
        return;
      }
      setClaims((prev) => [data.claim!, ...prev.filter((c) => c.id !== data.claim!.id)]);
      setNotes('');
      setNotice(
        data.claim.verificationMethod === 'dns'
          ? `Claim created for ${selectedProduct?.name}. Add the DNS TXT token below and click "Verify DNS Now" for instant owner activation.`
          : `Claim submitted for ${selectedProduct?.name} editorial review.`
      );
    } catch {
      setError('Network error while submitting claim.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyDns(claimId: string) {
    setVerifyingId(claimId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/claims/${encodeURIComponent(claimId)}/verify-dns`, {
        method: 'POST',
      });
      const data = (await res.json()) as {
        verified?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'DNS verification check failed.');
        return;
      }
      if (data.verified) {
        setNotice(data.message || 'DNS verified!');
        await loadClaimsAndAuth();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('verdicta-auth-changed'));
        }
      } else {
        setError(data.message || 'TXT record not detected yet.');
      }
    } catch {
      setError('Network error while running DNS check.');
    } finally {
      setVerifyingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {notice && (
        <div className="p-gutter-md rounded-md border border-[#00B67A] bg-[#00B67A]/10 text-[#007a52] dark:text-[#4AE3A8] font-body text-body-sm">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-gutter-md rounded-md border border-light-error bg-light-error-container text-light-on-error-container font-body text-body-sm">
          {error}
        </div>
      )}

      {/* Selected Profile Preview Card */}
      {selectedProduct && (
        <div className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Profile to Claim
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
                {selectedProduct.name}
              </span>
              <span className="font-mono text-mono-sm text-light-primary">
                {selectedProduct.websiteDomain}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full font-label text-label-sm ${
                  selectedProduct.claimed
                    ? 'bg-[#00B67A]/15 text-[#008A5C]'
                    : 'bg-light-surface-container-highest text-light-on-surface-variant'
                }`}
              >
                {selectedProduct.claimed ? 'Already Claimed' : 'Unclaimed Profile'}
              </span>
            </div>
          </div>
          <a
            href={getReviewPublicUrl(selectedProduct)}
            className="font-label text-label-md text-light-primary hover:underline"
          >
            View public profile →
          </a>
        </div>
      )}

      {loadingAuth ? (
        <div className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-md text-light-on-surface-variant">
          Checking session...
        </div>
      ) : !user ? (
        <div className="p-gutter-lg rounded-md border border-light-primary/40 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
              Sign in or create a Business Owner account to claim {selectedProduct?.name}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant max-w-prose">
              Claiming a profile requires an authenticated account so we can verify your organization and unlock official owner replies and your TrustBadge widget.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Link
              href={`/auth?mode=signup&role=owner&redirect=${encodeURIComponent(`/claim?product=${productSlug}`)}`}
              className="px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md"
            >
              Create Business Owner Account
            </Link>
            <Link
              href={`/auth?mode=signin&redirect=${encodeURIComponent(`/claim?product=${productSlug}`)}`}
              className="px-4 py-2 rounded border border-light-outline-variant hover:border-light-primary font-label text-label-md"
            >
              Sign In with Existing Account
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmitClaim}
          className="p-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-gutter-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-light-outline-variant/70">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Claiming as <strong>{user.name}</strong> ({user.email} · role: <code>{user.role}</code>)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-1">
              <label htmlFor="claim-profile" className="font-label text-label-md">
                Profile to Claim *
              </label>
              <select
                id="claim-profile"
                value={productSlug}
                onChange={(e) => setProductSlug(e.target.value)}
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm"
              >
                {catalog.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name} ({p.websiteDomain}) {p.claimed ? '— Claimed' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="claim-role" className="font-label text-label-md">
                Your Role at Company *
              </label>
              <input
                id="claim-role"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={companyRole}
                onChange={(e) => setCompanyRole(e.target.value)}
                placeholder="e.g. Founder, VP Support, DevRel"
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="claim-email" className="font-label text-label-md">
                  Work Email *
                </label>
                {workEmail.includes('@') && (
                  <span
                    className={`font-mono text-[11px] ${
                      domainMatches ? 'text-[#008A5C]' : 'text-light-tertiary'
                    }`}
                  >
                    {domainMatches
                      ? `Matches @${targetDomain}`
                      : `Does not match @${targetDomain} (DNS recommended)`}
                  </span>
                )}
              </div>
              <input
                id="claim-email"
                type="email"
                required
                value={workEmail}
                onChange={(e) => setWorkEmail(e.target.value)}
                placeholder={`you@${targetDomain || 'company.com'}`}
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="claim-method" className="font-label text-label-md">
                Verification Method
              </label>
              <select
                id="claim-method"
                value={verificationMethod}
                onChange={(e) => setVerificationMethod(e.target.value as 'dns' | 'editorial')}
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm"
              >
                <option value="dns">DNS TXT Record (Instant self-verification)</option>
                <option value="editorial">Editorial Team Manual Review</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="claim-notes" className="font-label text-label-md">
              Verification Notes (Optional)
            </label>
            <textarea
              id="claim-notes"
              rows={2}
              maxLength={800}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Official LinkedIn / support portal link or billing verification contact..."
              className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Missing your site completely?{' '}
              <Link href="/submit?mode=product" className="text-light-primary hover:underline">
                Submit a new site for lab review →
              </Link>
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md disabled:opacity-60"
            >
              {submitting ? 'Submitting Claim...' : 'Request Profile Ownership'}
            </button>
          </div>
        </form>
      )}

      {/* User's Active & Pending Claims */}
      {claims.length > 0 && (
        <section className="flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
            Your Profile Claims ({claims.length})
          </h2>
          {claims.map((c) => (
            <div
              key={c.id}
              className="p-gutter-md rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest flex flex-col gap-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-headline text-title-sm">{c.productName}</span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    {c.websiteDomain}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-label text-label-sm uppercase ${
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
                <a
                  href={getReviewPublicUrl({ slug: c.productSlug, websiteDomain: c.websiteDomain })}
                  className="font-label text-label-sm text-light-primary hover:underline"
                >
                  Open Profile →
                </a>
              </div>

              {c.status === 'pending' && c.verificationMethod === 'dns' && (
                <div className="p-3 rounded border border-light-outline-variant bg-light-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-label-sm">
                      Add this DNS TXT record on <code>{c.websiteDomain}</code>:
                    </span>
                    <code className="font-mono text-mono-sm text-light-primary select-all">
                      {c.verificationToken}
                    </code>
                  </div>
                  <button
                    type="button"
                    disabled={verifyingId === c.id}
                    onClick={() => handleVerifyDns(c.id)}
                    className="px-3.5 py-1.5 rounded bg-[#00B67A] text-white font-label text-label-sm shrink-0 disabled:opacity-60"
                  >
                    {verifyingId === c.id ? 'Checking DNS...' : 'Verify DNS Now'}
                  </button>
                </div>
              )}

              {c.status === 'approved' && (
                <p className="font-body text-body-sm text-[#008A5C]">
                  Verified owner active — visit the profile page to reply officially to customer reviews.
                </p>
              )}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
