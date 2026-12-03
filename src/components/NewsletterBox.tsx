'use client';

import { useState } from 'react';

export function NewsletterBox() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('loading');
    setMessage('');

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), focusCategory: 'all' }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setStatus('error');
        setMessage(data.error || 'Could not subscribe.');
      } else {
        setStatus('success');
        setMessage(data.message || 'Subscribed to weekly benchmark digests.');
        setEmail('');
      }
    } catch {
      setStatus('error');
      setMessage('Network error while subscribing.');
    }
  }

  return (
    <div className="flex flex-col gap-2 w-full md:max-w-md">
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
          Weekly Benchmark Digest
        </span>
        <span className="font-mono text-mono-sm text-light-secondary dark:text-dark-secondary">
          100% ad-free
        </span>
      </div>
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="email"
          required
          aria-label="Email address for weekly benchmark digest"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          className="w-full min-w-0 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container px-3 py-2 text-body-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
        />
        <button
          type="submit"
          disabled={status === 'loading'}
          className="shrink-0 px-3.5 py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-60 transition-colors"
        >
          {status === 'loading' ? 'Saving...' : 'Subscribe'}
        </button>
      </form>
      {message && (
        <p
          className={`font-body text-body-sm ${
            status === 'error'
              ? 'text-light-error dark:text-dark-error'
              : 'text-light-secondary dark:text-dark-secondary'
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
