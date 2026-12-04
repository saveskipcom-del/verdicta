'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PRODUCT_REVIEWS, getReviewPublicUrl, SITE_URL } from '@/data/reviews';

export interface SearchableProduct {
  slug: string;
  name: string;
  subCategory: string;
  categoryLabel?: string;
  startingPrice: string;
  editorialScore: number;
  websiteDomain?: string;
  url?: string;
}

interface SearchBarProps {
  initialQuery?: string;
  placeholder?: string;
  showTrending?: boolean;
  compact?: boolean;
  products?: SearchableProduct[];
  onNavigate?: () => void;
}

export function SearchBar({
  initialQuery = '',
  placeholder = 'Search Linear, Cloudflare, Notion...',
  showTrending = true,
  compact = false,
  products,
  onNavigate,
}: SearchBarProps) {
  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [catalog, setCatalog] = useState<SearchableProduct[]>(() => products || PRODUCT_REVIEWS);
  const [fetchedRemote, setFetchedRemote] = useState(Boolean(products));
  const [isSubdomain, setIsSubdomain] = useState(false);
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (products && products.length > 0) {
      setCatalog(products);
      setFetchedRemote(true);
    }
  }, [products]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const host = window.location.hostname.toLowerCase();
      setIsSubdomain(host.endsWith('.verdicta.org') && host !== 'verdicta.org');
    }
  }, []);

  async function ensureLiveCatalog() {
    if (fetchedRemote) return;
    setFetchedRemote(true);
    try {
      const res = await fetch('/api/products');
      if (!res.ok) return;
      const data = (await res.json()) as {
        products?: Array<{
          slug: string;
          name: string;
          subCategory: string;
          startingPrice: string;
          editorialScore: number;
          url?: string;
        }>;
      };
      if (Array.isArray(data.products) && data.products.length > 0) {
        setCatalog(data.products);
      }
    } catch {
      // Fall back quietly to static catalog
    }
  }

  const trimmed = query.trim().toLowerCase();
  const matches = trimmed
    ? catalog
        .filter((r) => {
          const hay = `${r.name} ${r.slug} ${r.subCategory} ${r.categoryLabel || ''} ${r.websiteDomain || ''} ${r.url || ''}`.toLowerCase();
          return hay.includes(trimmed);
        })
        .slice(0, 6)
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

  function navigateToPortalPath(path: string) {
    setOpen(false);
    onNavigate?.();
    if (isSubdomain) {
      window.location.href = `${SITE_URL}${path}`;
      return;
    }
    router.push(path);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const target = query.trim();
    if (target) {
      navigateToPortalPath(`/search?q=${encodeURIComponent(target)}`);
    } else {
      navigateToPortalPath('/reviews');
    }
  }

  function getTargetReviewHref(item: SearchableProduct): string {
    if (item.url) return item.url;
    return getReviewPublicUrl({ slug: item.slug, websiteDomain: item.websiteDomain });
  }

  return (
    <div ref={containerRef} className="relative flex flex-col gap-gutter-sm w-full">
      <form
        onSubmit={handleSubmit}
        role="search"
        className={`flex items-center w-full rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low focus-within:border-light-primary dark:focus-within:border-dark-primary focus-within:ring-2 focus-within:ring-light-primary/20 transition-all duration-state-change ${
          compact ? 'h-9' : 'shadow-card p-1'
        }`}
      >
        <span
          className={`material-symbols-outlined text-light-outline dark:text-dark-outline shrink-0 ${
            compact ? 'text-[18px] pl-2.5' : 'text-[20px] pl-3'
          }`}
          aria-hidden="true"
        >
          search
        </span>
        <input
          type="search"
          aria-label="Search reviews"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            void ensureLiveCatalog();
          }}
          onFocus={() => {
            setOpen(true);
            void ensureLiveCatalog();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false);
          }}
          placeholder={placeholder}
          className={`w-full min-w-0 border-0 bg-transparent text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:ring-0 ${
            compact ? 'px-2 py-1 text-body-sm' : 'px-3 py-2.5 text-body-md'
          }`}
        />
        <button
          type="submit"
          aria-label="Submit search"
          className={`shrink-0 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container transition-colors duration-state-change ${
            compact ? 'mr-1 px-2.5 py-1 text-label-sm font-label' : 'px-5 py-2'
          }`}
        >
          <span className={compact ? 'font-label text-label-sm' : 'font-label text-label-md'}>
            {compact ? 'Go' : 'Search'}
          </span>
        </button>
      </form>

      {open && matches.length > 0 && (
        <div
          role="listbox"
          aria-label="Suggested reviews"
          className={`absolute left-0 right-0 z-40 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container divide-y divide-light-outline-variant dark:divide-dark-outline-variant shadow-md ${
            compact ? 'top-11 min-w-[280px]' : 'top-12'
          }`}
        >
          {matches.map((item) => (
            <a
              key={item.slug}
              href={getTargetReviewHref(item)}
              onClick={() => {
                setOpen(false);
                onNavigate?.();
              }}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
            >
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                  {item.name}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {item.subCategory} · {item.startingPrice}
                </span>
              </div>
              <span className="font-mono text-mono-md text-light-secondary dark:text-dark-secondary tabular-nums shrink-0">
                {item.editorialScore.toFixed(1)} / 10
              </span>
            </a>
          ))}
          <button
            type="button"
            onClick={() => navigateToPortalPath(`/search?q=${encodeURIComponent(query.trim())}`)}
            className="w-full flex items-center justify-between px-3.5 py-2 bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-primary dark:text-dark-primary hover:underline text-left"
          >
            <span className="font-label text-label-md truncate">
              Search all results for &ldquo;{query.trim()}&rdquo;
            </span>
            <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>
      )}

      {showTrending && (
        <div className="flex flex-wrap items-center gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant pt-0.5">
          <span className="font-label text-label-sm mr-1">Trending:</span>
          {[
            { label: 'Linear', href: 'https://linear-app.verdicta.org' },
            { label: 'Perplexity Pro', href: 'https://perplexity-ai.verdicta.org' },
            { label: 'Cloudflare Pages', href: 'https://pages-cloudflare-com.verdicta.org' },
            { label: 'Notion', href: 'https://notion-so.verdicta.org' },
          ].map((chip) => (
            <Link
              key={chip.label}
              href={chip.href}
              className="px-2.5 py-1 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary hover:text-light-primary font-label text-label-sm transition-colors"
            >
              {chip.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
