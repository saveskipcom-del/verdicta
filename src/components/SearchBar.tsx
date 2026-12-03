'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PRODUCT_REVIEWS, getReviewPublicUrl } from '@/data/reviews';

interface SearchBarProps {
  initialQuery?: string;
  placeholder?: string;
  showTrending?: boolean;
}

export function SearchBar({
  initialQuery = '',
  placeholder = 'Search Linear, Cloudflare, Notion...',
  showTrending = true,
}: SearchBarProps) {
  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const trimmed = query.trim().toLowerCase();
  const matches = trimmed
    ? PRODUCT_REVIEWS.filter(
        (r) =>
          r.name.toLowerCase().includes(trimmed) ||
          r.subCategory.toLowerCase().includes(trimmed) ||
          r.categoryLabel.toLowerCase().includes(trimmed)
      ).slice(0, 5)
    : [];

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setOpen(false);
    const target = query.trim();
    if (target) {
      router.push(`/search?q=${encodeURIComponent(target)}`);
    } else {
      router.push('/reviews');
    }
  }

  return (
    <div ref={containerRef} className="relative flex flex-col gap-gutter-sm">
      <form
        onSubmit={handleSubmit}
        role="search"
        className="flex items-center w-full rounded border border-light-outline-variant bg-light-surface-container-lowest focus-within:border-light-primary focus-within:ring-2 focus-within:ring-light-primary/20 transition-colors duration-state-change"
      >
        <span className="material-symbols-outlined text-[20px] text-light-outline pl-3" aria-hidden="true">
          search
        </span>
        <input
          type="search"
          aria-label="Search reviews"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false);
          }}
          placeholder={placeholder}
          className="w-full min-w-0 border-0 bg-transparent px-3 py-2.5 text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:ring-0"
        />
        <button
          type="submit"
          aria-label="Submit search"
          className="mr-1.5 shrink-0 px-3 py-1.5 rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change"
        >
          <span className="font-label text-label-md">Search</span>
        </button>
      </form>

      {open && matches.length > 0 && (
        <div
          role="listbox"
          aria-label="Suggested reviews"
          className="absolute top-12 left-0 right-0 z-20 rounded-md border border-light-outline-variant bg-light-surface-container-lowest divide-y divide-light-outline-variant shadow-sm"
        >
          {matches.map((item) => (
            <Link
              key={item.slug}
              href={getReviewPublicUrl(item)}
              onClick={() => setOpen(false)}
              className="flex items-center justify-between px-3.5 py-2.5 hover:bg-light-surface-container-low transition-colors"
            >
              <div className="flex flex-col">
                <span className="font-label text-label-lg text-light-on-surface">{item.name}</span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {item.subCategory} · {item.startingPrice}
                </span>
              </div>
              <span className="font-mono text-mono-md text-light-secondary tabular-nums">
                {item.editorialScore.toFixed(1)} / 10
              </span>
            </Link>
          ))}
          <Link
            href={`/search?q=${encodeURIComponent(query.trim())}`}
            onClick={() => setOpen(false)}
            className="flex items-center justify-between px-3.5 py-2 bg-light-surface-container-low text-light-primary hover:underline"
          >
            <span className="font-label text-label-md">
              Search all results for &ldquo;{query.trim()}&rdquo;
            </span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              arrow_forward
            </span>
          </Link>
        </div>
      )}

      {showTrending && (
        <div className="flex flex-wrap items-center gap-gutter-sm text-light-on-surface-variant">
          <span className="font-label text-label-sm">Trending:</span>
          <Link href="https://perplexity.ai.verdicta.org" className="text-light-primary hover:underline">
            <span className="font-label text-label-sm">Perplexity Pro</span>
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="https://pages.cloudflare.com.verdicta.org" className="text-light-primary hover:underline">
            <span className="font-label text-label-sm">Cloudflare Pages</span>
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="https://linear.app.verdicta.org" className="text-light-primary hover:underline">
            <span className="font-label text-label-sm">Linear</span>
          </Link>
        </div>
      )}
    </div>
  );
}
