'use client';

import { useEffect, useState } from 'react';
import { SITE_URL } from '@/data/reviews';
import {
  clearCompareLocal,
  ENGAGEMENT_EVENT_NAME,
  readTasteGraph,
  toggleCompareLocal,
} from '@/lib/engagement';

interface CompareCatalogItem {
  slug: string;
  name: string;
  category: string;
  subCategory: string;
  editorialScore: number;
  userRating: number;
  userReviewCount: number;
  startingPrice: string;
  hasFreeTier: boolean;
  isOpenSource: boolean;
  url: string;
}

export function CompareDock() {
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [catalog, setCatalog] = useState<CompareCatalogItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  useEffect(() => {
    const sync = () => {
      const taste = readTasteGraph();
      setCompareSlugs(taste.compareSlugs);
      if (taste.compareSlugs.length === 0) {
        setModalOpen(false);
      }
    };
    sync();
    window.addEventListener(ENGAGEMENT_EVENT_NAME, sync);
    return () => window.removeEventListener(ENGAGEMENT_EVENT_NAME, sync);
  }, []);

  useEffect(() => {
    if (compareSlugs.length === 0 || catalog.length > 0 || loadingCatalog) return;
    let active = true;
    setLoadingCatalog(true);
    fetch('/api/profiles')
      .then((res) => (res.ok ? res.json() : null) as Promise<{ profiles?: CompareCatalogItem[] } | null>)
      .then((data) => {
        if (active && Array.isArray(data?.profiles)) {
          setCatalog(data.profiles);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });
    return () => {
      active = false;
    };
  }, [compareSlugs.length, catalog.length, loadingCatalog]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  if (compareSlugs.length === 0) return null;

  const selectedItems = compareSlugs.map((slug) => {
    const found = catalog.find((c) => c.slug === slug);
    return (
      found || {
        slug,
        name: slug.replace(/-/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()),
        category: '',
        subCategory: 'Profile',
        editorialScore: 0,
        userRating: 0,
        userReviewCount: 0,
        startingPrice: '—',
        hasFreeTier: false,
        isOpenSource: false,
        url: `${SITE_URL}/reviews/${slug}`,
      }
    );
  });

  const bestEditorial = Math.max(...selectedItems.map((i) => i.editorialScore || 0));

  return (
    <>
      <div
        role="region"
        aria-label="Side-by-side profile comparison dock"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-3xl rounded-xl border border-light-primary/40 bg-white/95 backdrop-blur-md shadow-hero px-4 py-3 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary shrink-0">
            <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
              compare_arrows
            </span>
            Compare ({compareSlugs.length}/3):
          </span>
          {selectedItems.map((item) => (
            <span
              key={item.slug}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-surface-variant text-light-on-surface font-label text-label-sm border border-light-primary/20"
            >
              <span className="max-w-[110px] truncate">{item.name}</span>
              <button
                type="button"
                aria-label={`Remove ${item.name} from comparison`}
                onClick={() => toggleCompareLocal(item.slug)}
                className="inline-flex items-center justify-center text-light-on-surface-variant hover:text-light-error"
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  close
                </span>
              </button>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => clearCompareLocal()}
            className="px-2.5 py-1.5 rounded-lg border border-light-outline-variant text-light-on-surface-variant hover:text-light-error hover:border-light-error font-label text-label-sm"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-4 py-1.5 rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm shadow-sm transition-colors"
          >
            Compare Side-by-Side
          </button>
        </div>
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="compare-modal-heading"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="w-full max-w-4xl max-h-[85vh] overflow-y-auto rounded-xl border border-light-outline-variant bg-light-surface-container-lowest shadow-hero p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[22px] text-light-primary" aria-hidden="true">
                  compare_arrows
                </span>
                <h2 id="compare-modal-heading" className="font-headline text-headline-md text-light-on-surface">
                  Side-by-Side Trust Comparison
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close comparison dialog"
                onClick={() => setModalOpen(false)}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-light-outline-variant hover:border-light-primary text-light-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {selectedItems.length < 2 && (
              <p className="p-3 rounded-lg bg-light-surface-variant text-light-on-surface font-body text-body-sm">
                Pin 1 or 2 more profiles anywhere on Verdicta to compare scores, pricing, and free tiers side-by-side.
              </p>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                    <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant w-40">
                      Metric
                    </th>
                    {selectedItems.map((item) => (
                      <th key={item.slug} className="px-4 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <a
                            href={item.url}
                            className="font-headline text-headline-sm text-light-primary hover:underline"
                          >
                            {item.name}
                          </a>
                          <button
                            type="button"
                            aria-label={`Remove ${item.name}`}
                            onClick={() => toggleCompareLocal(item.slug)}
                            className="text-light-on-surface-variant hover:text-light-error"
                          >
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                              close
                            </span>
                          </button>
                        </div>
                        <span className="font-mono text-[11px] text-light-on-surface-variant block">
                          {item.subCategory}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant font-body text-body-sm">
                  <tr>
                    <td className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                      Verdicta Score
                    </td>
                    {selectedItems.map((item) => {
                      const isWinner = item.editorialScore > 0 && item.editorialScore === bestEditorial && selectedItems.length > 1;
                      return (
                        <td key={item.slug} className="px-4 py-3 font-mono font-bold tabular-nums">
                          <span
                            className={
                              isWinner
                                ? 'px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container'
                                : 'text-light-on-surface'
                            }
                          >
                            {item.editorialScore > 0 ? `${item.editorialScore.toFixed(1)} / 10` : 'Loading...'}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                      Community TrustScore
                    </td>
                    {selectedItems.map((item) => (
                      <td key={item.slug} className="px-4 py-3 font-mono tabular-nums text-light-on-surface">
                        {item.userReviewCount > 0
                          ? `${item.userRating.toFixed(1)} ★ (${item.userReviewCount.toLocaleString()})`
                          : 'First Verdict'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                      Starting Price
                    </td>
                    {selectedItems.map((item) => (
                      <td key={item.slug} className="px-4 py-3 font-mono text-light-on-surface">
                        {item.startingPrice}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                      Free Tier
                    </td>
                    {selectedItems.map((item) => (
                      <td key={item.slug} className="px-4 py-3">
                        <span
                          className={
                            item.hasFreeTier
                              ? 'text-light-secondary font-label text-label-sm'
                              : 'text-light-on-surface-variant'
                          }
                        >
                          {item.hasFreeTier ? 'Yes · Free plan available' : 'Paid only'}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                      Open Source
                    </td>
                    {selectedItems.map((item) => (
                      <td key={item.slug} className="px-4 py-3 text-light-on-surface-variant">
                        {item.isOpenSource ? 'Open source' : 'Proprietary'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                      Actions
                    </td>
                    {selectedItems.map((item) => (
                      <td key={item.slug} className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <a
                            href={item.url}
                            className="px-3 py-1.5 rounded-lg bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container"
                          >
                            Read Review →
                          </a>
                          <a
                            href={`${SITE_URL}/submit?mode=review&profile=${encodeURIComponent(item.slug)}`}
                            className="px-3 py-1.5 rounded-lg border border-light-outline-variant hover:border-light-primary font-label text-label-sm text-light-on-surface"
                          >
                            Write Review
                          </a>
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
