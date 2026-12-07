'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PRODUCT_REVIEWS, getReviewPublicUrl, SITE_URL } from '@/data/reviews';
import {
  ENGAGEMENT_EVENT_NAME,
  readTasteGraph,
  recordSearchIntent,
} from '@/lib/engagement';

export interface SearchableProduct {
  slug: string;
  name: string;
  category?: string;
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
  const [recentQueries, setRecentQueries] = useState<string[]>([]);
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
    const syncRecent = () => {
      setRecentQueries(readTasteGraph().recentQueries);
    };
    syncRecent();
    window.addEventListener(ENGAGEMENT_EVENT_NAME, syncRecent);
    return () => window.removeEventListener(ENGAGEMENT_EVENT_NAME, syncRecent);
  }, []);

  async function ensureLiveCatalog() {
    if (fetchedRemote) return;
    setFetchedRemote(true);
    try {
      const res = await fetch('/api/profiles');
      if (!res.ok) return;
      const data = (await res.json()) as {
        profiles?: Array<{
          slug: string;
          name: string;
          category?: string;
          subCategory: string;
          startingPrice: string;
          editorialScore: number;
          url?: string;
        }>;
        products?: Array<{
          slug: string;
          name: string;
          category?: string;
          subCategory: string;
          startingPrice: string;
          editorialScore: number;
          url?: string;
        }>;
      };
      const items = data.profiles || data.products;
      if (Array.isArray(items) && items.length > 0) {
        setCatalog(items);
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
      recordSearchIntent(target, matches[0]?.category);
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
        className={`flex items-center w-full rounded-xl border border-light-outline-variant bg-light-surface-container-lowest focus-within:border-light-primary focus-within:ring-2 focus-within:ring-light-primary/20 transition-all duration-state-change ${
          compact ? 'h-9' : 'shadow-card p-1'
        }`}
      >
        <span
          className={`material-symbols-outlined text-light-outline shrink-0 ${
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
          className={`w-full min-w-0 border-0 bg-transparent text-light-on-surface placeholder:text-light-outline focus:outline-none focus:ring-0 ${
            compact ? 'px-2 py-1 text-body-sm' : 'px-3 py-2.5 text-body-md'
          }`}
        />
        <button
          type="submit"
          aria-label="Submit search"
          className={`shrink-0 rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change ${
            compact ? 'mr-1 px-2.5 py-1 text-label-sm font-label' : 'px-5 py-2'
          }`}
        >
          <span className={compact ? 'font-label text-label-sm' : 'font-label text-label-md'}>
            {compact ? 'Go' : 'Search'}
          </span>
        </button>
      </form>

      {open && !trimmed && recentQueries.length > 0 && (
        <div
          role="region"
          aria-label="Recent searches"
          className={`absolute left-0 right-0 z-40 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-3 shadow-md flex flex-col gap-2 ${
            compact ? 'top-11 min-w-[260px]' : 'top-12'
          }`}
        >
          <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant">
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              history
            </span>
            Your Recent Searches
          </span>
          <div className="flex flex-wrap gap-1.5">
            {recentQueries.map((rq) => (
              <button
                key={rq}
                type="button"
                onClick={() => {
                  setQuery(rq);
                  recordSearchIntent(rq);
                  navigateToPortalPath(`/search?q=${encodeURIComponent(rq)}`);
                }}
                className="px-2.5 py-1 rounded-full border border-light-outline-variant bg-light-surface-container-low hover:border-light-primary hover:text-light-primary font-label text-label-sm text-light-on-surface transition-colors"
              >
                {rq}
              </button>
            ))}
          </div>
        </div>
      )}

      {open && matches.length > 0 && (
        <div
          role="listbox"
          aria-label="Suggested reviews"
          className={`absolute left-0 right-0 z-40 rounded-md border border-light-outline-variant bg-light-surface-container-lowest divide-y divide-light-outline-variant shadow-md ${
            compact ? 'top-11 min-w-[280px]' : 'top-12'
          }`}
        >
          {matches.map((item) => (
            <a
              key={item.slug}
              href={getTargetReviewHref(item)}
              onClick={() => {
                if (query.trim().length >= 2) {
                  recordSearchIntent(query.trim(), item.category);
                }
                setOpen(false);
                onNavigate?.();
              }}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-light-surface-container-low transition-colors"
            >
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-lg text-light-on-surface truncate">
                  {item.name}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                  {item.subCategory} · {item.startingPrice}
                </span>
              </div>
              <span className="font-mono text-mono-md text-light-secondary tabular-nums shrink-0">
                {item.editorialScore.toFixed(1)} / 10
              </span>
            </a>
          ))}
          <button
            type="button"
            onClick={() => {
              recordSearchIntent(query.trim(), matches[0]?.category);
              navigateToPortalPath(`/search?q=${encodeURIComponent(query.trim())}`);
            }}
            className="w-full flex items-center justify-between px-3.5 py-2 bg-light-surface-container-low text-light-primary hover:underline text-left"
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
        <div className="flex flex-wrap items-center gap-1.5 text-light-on-surface-variant pt-0.5">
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
              className="px-2.5 py-1 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:border-light-primary hover:text-light-primary font-label text-label-sm transition-colors"
            >
              {chip.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
