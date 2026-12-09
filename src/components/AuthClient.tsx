'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { PublicUser } from '@/lib/d1';

interface AuthClientProps {
  initialMode: 'signin' | 'signup';
  initialRole: 'user' | 'owner';
  redirectTo: string;
}

export function AuthClient({ initialMode, initialRole, redirectTo }: AuthClientProps) {
  const router = useRouter();
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [accountRole, setAccountRole] = useState<'user' | 'owner'>(initialRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [currentUser, setCurrentUser] = useState<PublicUser | null>(null);
  const [claimedSlugs, setClaimedSlugs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resendingEmail, setResendingEmail] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('verified') === '1') {
        setNotice('Email confirmed! Your Verdicta account email is verified.');
      } else if (sp.get('verify_error')) {
        setError('This confirmation link is invalid or has expired. Please request a new one below.');
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null) as Promise<{
        authenticated?: boolean;
        user?: PublicUser | null;
        claimedSlugs?: string[];
      } | null>)
      .then((data) => {
        if (!active || !data) return;
        if (data.authenticated && data.user) {
          setCurrentUser(data.user);
          setClaimedSlugs(data.claimedSlugs || []);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function notifyHeader() {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('verdicta-auth-changed'));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    setNotice(null);

    try {
      const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const payload =
        mode === 'signup'
          ? {
              name: name.trim(),
              email: email.trim(),
              roleTitle: roleTitle.trim(),
              role: accountRole,
              password,
            }
          : {
              email: email.trim(),
              password,
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        error?: string;
        user?: PublicUser;
        claimedSlugs?: string[];
        emailVerificationSent?: boolean;
      };

      if (!res.ok || !data.user) {
        setError(data.error || 'Authentication failed.');
        return;
      }

      setCurrentUser(data.user);
      setClaimedSlugs(data.claimedSlugs || []);
      notifyHeader();
      setNotice(
        mode === 'signup'
          ? data.emailVerificationSent
            ? `Welcome, ${data.user.name}! We sent a confirmation email to ${data.user.email}. Please check your inbox and click the link to confirm.`
            : `Welcome, ${data.user.name}! Your account is ready. Please confirm your email from your account card below.`
          : `Signed in as ${data.user.name} (${data.user.role}).`
      );
      router.refresh();

      if (redirectTo && !(mode === 'signup' && data.emailVerificationSent)) {
        if (redirectTo.startsWith('/')) {
          router.push(redirectTo);
        } else if (typeof window !== 'undefined') {
          window.location.href = redirectTo;
        }
      }
    } catch {
      setError('Network error while authenticating.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResendVerification() {
    if (resendingEmail) return;
    setResendingEmail(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/resend-verification', { method: 'POST' });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to resend confirmation email.');
      } else {
        setNotice(data.message || 'Confirmation email sent! Please check your inbox.');
      }
    } catch {
      setError('Network error while sending confirmation email.');
    } finally {
      setResendingEmail(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setCurrentUser(null);
    setClaimedSlugs([]);
    notifyHeader();
    router.refresh();
  }

  if (checkingSession) {
    return (
      <div className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-md text-light-on-surface-variant">
        Checking account session...
      </div>
    );
  }

  if (currentUser) {
    const roleLabel =
      currentUser.role === 'admin'
        ? 'Editorial Admin'
        : currentUser.role === 'owner'
        ? 'Business / Profile Owner'
        : 'Community Member';

    return (
      <div className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-gutter-md">
        {notice && (
          <div className="p-gutter-md rounded border border-light-secondary bg-light-secondary-container/30 text-light-on-secondary-container font-body text-body-sm">
            {notice}
          </div>
        )}
        {error && (
          <div className="p-gutter-md rounded border border-light-error/50 bg-light-error/10 text-light-error font-body text-body-sm">
            {error}
          </div>
        )}
        {currentUser.emailVerified === false && (
          <div className="p-gutter-md rounded border border-amber-300 bg-amber-50 text-amber-900 font-body text-body-sm flex flex-wrap items-center justify-between gap-3">
            <span>
              Please confirm your email address (<strong>{currentUser.email}</strong>) via the link sent from{' '}
              <span className="font-mono text-xs">noreply@verdicta.org</span>.
            </span>
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={resendingEmail}
              className="px-3 py-1.5 rounded bg-amber-700 text-white hover:bg-amber-800 disabled:opacity-60 font-label text-label-sm"
            >
              {resendingEmail ? 'Sending...' : 'Resend Confirmation Email'}
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-md border-b border-light-outline-variant">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                {currentUser.name}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-light-primary/12 text-light-primary font-label text-label-sm">
                {roleLabel}
              </span>
            </div>
            <p className="font-mono text-mono-sm text-light-on-surface-variant">
              {currentUser.email}
              {currentUser.roleTitle ? ` · ${currentUser.roleTitle}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2 rounded border border-light-error/60 text-light-error hover:bg-light-error/10 font-label text-label-md"
          >
            Sign Out
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-sm">
          <Link
            href="/my-reviews"
            className="p-gutter-md rounded border border-light-outline-variant hover:border-light-primary transition-colors flex flex-col gap-1"
          >
            <span className="font-label text-label-lg text-light-primary">
              My Reviews &amp; Claims
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Edit/delete your reviews and check claim verification status.
            </span>
          </Link>

          <Link
            href="/claim"
            className="p-gutter-md rounded border border-light-outline-variant hover:border-light-primary transition-colors flex flex-col gap-1"
          >
            <span className="font-label text-label-lg text-light-primary">
              Claim a Company Profile
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {claimedSlugs.length > 0
                ? `Managing ${claimedSlugs.length} verified profile(s). Claim another →`
                : 'Verify domain ownership to reply publicly to customer reviews.'}
            </span>
          </Link>

          <Link
            href="/submit?mode=review"
            className="p-gutter-md rounded border border-light-outline-variant hover:border-light-primary transition-colors flex flex-col gap-1"
          >
            <span className="font-label text-label-lg text-light-primary">
              Write a Review
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Publish verified practitioner feedback on any software profile.
            </span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Mode Switcher */}
      <div className="flex items-center gap-gutter-md border-b border-light-outline-variant">
        <button
          type="button"
          onClick={() => {
            setMode('signin');
            setError(null);
          }}
          className={`pb-3 px-1 border-b-2 font-label text-label-lg transition-colors ${
            mode === 'signin'
              ? 'border-light-primary text-light-primary'
              : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('signup');
            setError(null);
          }}
          className={`pb-3 px-1 border-b-2 font-label text-label-lg transition-colors ${
            mode === 'signup'
              ? 'border-light-primary text-light-primary'
              : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          Create Account (Sign Up)
        </button>
      </div>

      {error && (
        <div className="p-gutter-md rounded-md border border-light-error bg-light-error-container text-light-on-error-container font-body text-body-sm">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col gap-gutter-md"
      >
        {mode === 'signup' && (
          <>
            <div className="flex flex-col gap-2">
              <span className="font-label text-label-md text-light-on-surface">
                Select Account Role
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setAccountRole('user')}
                  className={`p-3 rounded-md border text-left transition-colors ${
                    accountRole === 'user'
                      ? 'border-light-primary bg-light-primary/8 ring-1 ring-light-primary'
                      : 'border-light-outline-variant hover:border-light-primary/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-lg text-light-on-surface">
                      Reviewer (User)
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                      rate_review
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                    Publish verified reviews, manage your ratings, vote helpful, and track replies.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setAccountRole('owner')}
                  className={`p-3 rounded-md border text-left transition-colors ${
                    accountRole === 'owner'
                      ? 'border-[#00B67A] bg-[#00B67A]/8 ring-1 ring-[#00B67A]'
                      : 'border-light-outline-variant hover:border-[#00B67A]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-lg text-light-on-surface">
                      Business / Profile Owner
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-[#00B67A]" aria-hidden="true">
                      verified
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                    Claim your company domain, verify via DNS TXT, and reply officially to reviews.
                  </p>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-1">
                <label htmlFor="auth-name" className="font-label text-label-md">
                  Full Name *
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Jordan Lee"
                  className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="auth-title" className="font-label text-label-md">
                  {accountRole === 'owner' ? 'Company Role / Title' : 'Job Role (Optional)'}
                </label>
                <input
                  id="auth-title"
                  type="text"
                  maxLength={80}
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  placeholder={accountRole === 'owner' ? 'e.g. Head of Support' : 'e.g. Staff Engineer'}
                  className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm"
                />
              </div>
            </div>
          </>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-1">
            <label htmlFor="auth-email" className="font-label text-label-md">
              Email Address *
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={accountRole === 'owner' ? 'you@company.com' : 'you@domain.com'}
              className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="auth-password" className="font-label text-label-md">
              Password {mode === 'signup' ? '(min 8 chars)' : ''} *
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={mode === 'signup' ? 8 : 1}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            {mode === 'signin'
              ? 'New to Verdicta? Switch to Create Account.'
              : 'Admin roles are granted strictly by Editorial Admin.'}
          </span>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg disabled:opacity-60"
          >
            {loading
              ? mode === 'signup'
                ? 'Creating account...'
                : 'Signing in...'
              : mode === 'signup'
              ? `Create ${accountRole === 'owner' ? 'Owner' : 'Reviewer'} Account`
              : 'Sign In'}
          </button>
        </div>
      </form>
    </div>
  );
}
