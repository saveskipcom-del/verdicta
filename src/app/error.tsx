'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Keep error logging minimal and free of sensitive details in production
    console.error('Verdicta UI error:', error?.message || 'Unknown error');
  }, [error]);

  return (
    <main className="flex-1 max-w-3xl w-full mx-auto px-gutter-md py-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-md">
      <div className="p-gutter-xl rounded-xl border border-light-outline-variant bg-light-surface-container-lowest shadow-card flex flex-col items-center gap-gutter-sm">
        <span
          className="material-symbols-outlined text-[40px] text-light-primary"
          aria-hidden="true"
        >
          error_outline
        </span>
        <h1 className="font-headline text-headline-md text-light-on-surface">
          Something went wrong while loading this page
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
          Please try refreshing this view. If the issue persists, return to the home directory.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="px-5 py-2.5 rounded-lg border border-light-outline-variant hover:border-light-primary font-label text-label-md"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
