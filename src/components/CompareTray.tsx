'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { SITE_URL } from '@/data/reviews';

interface CompareItem {
  slug: string;
  name: string;
}

interface CompareTrayContextValue {
  items: CompareItem[];
  toggleItem: (item: CompareItem) => void;
  hasItem: (slug: string) => boolean;
  clear: () => void;
}

const CompareTrayContext = createContext<CompareTrayContextValue>({
  items: [],
  toggleItem: () => {},
  hasItem: () => false,
  clear: () => {},
});

const STORAGE_KEY = 'verdicta_compare_items_v1';

export function CompareTrayProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CompareItem[]>([]);
  const [isSubdomain, setIsSubdomain] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const host = window.location.hostname.toLowerCase();
      setIsSubdomain(host.endsWith('.verdicta.org') && host !== 'verdicta.org');
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CompareItem[];
        if (Array.isArray(parsed)) setItems(parsed.slice(0, 3));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const persist = (next: CompareItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const toggleItem = (item: CompareItem) => {
    const exists = items.some((i) => i.slug === item.slug);
    if (exists) {
      persist(items.filter((i) => i.slug !== item.slug));
      return;
    }
    const next = items.length >= 3 ? [...items.slice(1), item] : [...items, item];
    persist(next);
  };

  const hasItem = (slug: string) => items.some((i) => i.slug === slug);
  const clear = () => persist([]);

  return (
    <CompareTrayContext.Provider value={{ items, toggleItem, hasItem, clear }}>
      {children}
      {items.length > 0 && (
        <div
          role="region"
          aria-label="Comparison tray"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl rounded-md border border-light-outline bg-light-surface-container-lowest dark:bg-dark-surface-container-low dark:border-dark-outline-variant px-4 py-3 shadow-md flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary">
              Compare ({items.length}/3):
            </span>
            {items.map((item) => (
              <button
                key={item.slug}
                type="button"
                onClick={() => toggleItem(item)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
              >
                <span>{item.name}</span>
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  close
                </span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={clear}
              className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline"
            >
              Clear
            </button>
            {isSubdomain ? (
              <a
                href={`${SITE_URL}/compare?tools=${items.map((i) => i.slug).join(',')}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  compare_arrows
                </span>
                Compare now
              </a>
            ) : (
              <Link
                href={`/compare?tools=${items.map((i) => i.slug).join(',')}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  compare_arrows
                </span>
                Compare now
              </Link>
            )}
          </div>
        </div>
      )}
    </CompareTrayContext.Provider>
  );
}

export function useCompareTray() {
  return useContext(CompareTrayContext);
}
