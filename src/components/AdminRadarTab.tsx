'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES, type ProductReview as CatalogProduct } from '@/data/reviews';
import type { AdminProductInput as DraftProductInput } from '@/lib/d1';
import {
  RADAR_FOCUSES,
  RADAR_GEOS,
  RADAR_TIMEFRAMES,
  resolveRadarTimeframe,
  type LiveTrendSignalStats,
  type RadarTimeframeId,
  type RadarTrendItem,
} from '@/lib/trends-radar';
import { PaginationBar } from '@/components/PaginationBar';
import { paginateItems } from '@/lib/pagination';

interface AdminRadarTabProps {
  onProductAdded: () => Promise<void>;
  onOpenDraft: (draft: DraftProductInput) => void;
  onToast: (msg: string) => void;
}

export function AdminRadarTab({
  onProductAdded,
  onOpenDraft,
  onToast,
}: AdminRadarTabProps) {
  const [items, setItems] = useState<RadarTrendItem[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [geo, setGeo] = useState('US');
  const [timeframe, setTimeframe] = useState<RadarTimeframeId>('now 7-d');
  const [focus, setFocus] = useState('all');
  const [customQuery, setCustomQuery] = useState('');
  const [signalStats, setSignalStats] = useState<LiveTrendSignalStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Per-row & batch 1-click AI generating state
  const [addingId, setAddingId] = useState<string | null>(null);
  const [rowError, setRowError] = useState<Record<string, string>>({});
  const [batchState, setBatchState] = useState<{
    running: boolean;
    done: number;
    total: number;
    added: number;
    failed: number;
    currentBrand: string;
  } | null>(null);
  const batchCancelRef = useRef(false);

  // Client filters & pagination
  const [filterText, setFilterText] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'added'>('all');
  const [sortBy, setSortBy] = useState<'opportunity' | 'volume' | 'latest'>('opportunity');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/radar', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null) as Promise<{ items?: RadarTrendItem[] } | null>)
      .then((json) => {
        if (active && json?.items) {
          setItems(json.items);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingInitial(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleScanTrends(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (scanning) return;
    setScanning(true);
    setError(null);
    setRowError({});

    try {
      const res = await fetch('/api/admin/radar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          geo,
          timeframe,
          focus,
          customQuery: customQuery.trim() || undefined,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        items?: RadarTrendItem[];
        signalStats?: LiveTrendSignalStats;
      };
      if (!res.ok) {
        setError(json.error || 'Could not scan Google Trends.');
        return;
      }
      setItems(json.items || []);
      setSignalStats(json.signalStats || null);
      setPage(1);
      onToast(`Radar discovered ${(json.items || []).length} trending review opportunities.`);
    } catch {
      setError('Network error while scanning Google Trends.');
    } finally {
      setScanning(false);
    }
  }

  async function publishRadarItemWithAi(
    item: RadarTrendItem,
    options?: { autoSave?: boolean; overwrite?: boolean; skipCatalogRefresh?: boolean }
  ): Promise<'added' | 'duplicate' | 'draft' | 'failed'> {
    const autoSave = options?.autoSave !== false;
    const overwrite = options?.overwrite === true;

    setAddingId(item.id);
    setRowError((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });

    try {
      const res = await fetch('/api/admin/ai-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: item.targetUrl,
          autoSave,
          overwrite,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        duplicate?: boolean;
        existingSlug?: string;
        existingReviewUrl?: string;
        product?: CatalogProduct;
        draft?: DraftProductInput;
        reviewUrl?: string;
        modelUsed?: string;
      };

      if (res.status === 409 && json.duplicate && json.existingReviewUrl) {
        setItems((prev) =>
          prev.map((row) =>
            row.id === item.id
              ? {
                  ...row,
                  status: 'added',
                  alreadyIndexed: true,
                  existingReviewUrl: json.existingReviewUrl,
                  generatedSlug: json.existingSlug || row.generatedSlug,
                  generatedReviewUrl: json.existingReviewUrl,
                }
              : row
          )
        );
        await fetch('/api/admin/radar', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: item.id,
            status: 'added',
            generatedSlug: json.existingSlug,
            generatedReviewUrl: json.existingReviewUrl,
          }),
        }).catch(() => {});
        if (!options?.skipCatalogRefresh) {
          onToast(`${item.brandName} is already indexed cleanly on Verdicta.`);
        }
        return 'duplicate';
      }

      if (!res.ok) {
        setRowError((prev) => ({
          ...prev,
          [item.id]: json.error || 'AI generation failed for this URL.',
        }));
        return 'failed';
      }

      if (!autoSave && json.draft) {
        onOpenDraft(json.draft);
        onToast(`Draft ready for ${item.brandName} (${json.modelUsed || 'Gemini AI'}).`);
        return 'draft';
      }

      if (json.product && json.reviewUrl) {
        setItems((prev) =>
          prev.map((row) =>
            row.id === item.id
              ? {
                  ...row,
                  status: 'added',
                  alreadyIndexed: true,
                  generatedSlug: json.product!.slug,
                  generatedReviewUrl: json.reviewUrl!,
                  existingReviewUrl: json.reviewUrl!,
                }
              : row
          )
        );
        await fetch('/api/admin/radar', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: item.id,
            status: 'added',
            generatedSlug: json.product.slug,
            generatedReviewUrl: json.reviewUrl,
          }),
        }).catch(() => {});
        if (!options?.skipCatalogRefresh) {
          onToast(
            `Published ${json.product.name} (${json.product.editorialScore.toFixed(1)}/10) with AI!`
          );
          await onProductAdded();
        }
        return 'added';
      }
      return 'failed';
    } catch {
      setRowError((prev) => ({
        ...prev,
        [item.id]: 'Network error while generating review.',
      }));
      return 'failed';
    } finally {
      setAddingId(null);
    }
  }

  async function handleOneClickAddWithAi(
    item: RadarTrendItem,
    options?: { autoSave?: boolean; overwrite?: boolean }
  ) {
    if (addingId || batchState?.running) return;
    await publishRadarItemWithAi(item, options);
  }

  async function handleAddAllWithAi() {
    if (addingId || batchState?.running || scanning) return;
    const queue = filteredItems.filter((i) => i.status !== 'added' && !i.alreadyIndexed);
    if (queue.length === 0) return;

    batchCancelRef.current = false;
    let added = 0;
    let failed = 0;
    let done = 0;

    setBatchState({
      running: true,
      done: 0,
      total: queue.length,
      added: 0,
      failed: 0,
      currentBrand: queue[0].brandName,
    });

    for (const item of queue) {
      if (batchCancelRef.current) break;

      setBatchState({
        running: true,
        done,
        total: queue.length,
        added,
        failed,
        currentBrand: item.brandName,
      });

      const outcome = await publishRadarItemWithAi(item, {
        autoSave: true,
        skipCatalogRefresh: true,
      });
      if (outcome === 'added' || outcome === 'duplicate') {
        added += 1;
      } else {
        failed += 1;
      }
      done += 1;
    }

    const wasStopped = batchCancelRef.current;
    setBatchState(null);
    batchCancelRef.current = false;

    if (added > 0) {
      await onProductAdded();
    }

    const summary = wasStopped
      ? `Stopped batch: published ${added} of ${queue.length} profiles${failed > 0 ? ` (${failed} failed)` : ''}.`
      : `Added ${added} of ${queue.length} trending profiles with AI${failed > 0 ? ` (${failed} failed — see row notes)` : ''}!`;
    onToast(summary);
  }

  async function handleDismiss(id: string) {
    setItems((prev) => prev.filter((r) => r.id !== id));
    await fetch('/api/admin/radar', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: 'dismissed' }),
    }).catch(() => {});
  }

  const filteredItems = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const list = items.filter((item) => {
      const isAdded = item.status === 'added' || Boolean(item.alreadyIndexed);
      if (statusFilter === 'new' && isAdded) return false;
      if (statusFilter === 'added' && !isAdded) return false;
      if (q) {
        const hay = `${item.topic} ${item.brandName} ${item.domain} ${item.whyTrending} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'volume') {
        return b.volumeNumeric - a.volumeNumeric || b.opportunityScore - a.opportunityScore;
      }
      if (sortBy === 'latest') {
        return b.scannedAt.localeCompare(a.scannedAt) || b.opportunityScore - a.opportunityScore;
      }
      return b.opportunityScore - a.opportunityScore || b.volumeNumeric - a.volumeNumeric;
    });
  }, [items, filterText, statusFilter, sortBy]);

  const pagination = useMemo(() => paginateItems(filteredItems, page, 10), [filteredItems, page]);
  const newCount = useMemo(
    () => items.filter((i) => i.status !== 'added' && !i.alreadyIndexed).length,
    [items]
  );
  const pendingFilteredCount = useMemo(
    () => filteredItems.filter((i) => i.status !== 'added' && !i.alreadyIndexed).length,
    [filteredItems]
  );

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Scanner Header Card */}
      <section className="p-gutter-lg rounded-md border border-light-primary/35 bg-light-surface-container-lowest shadow-card flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-primary/12 text-light-primary">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                radar
              </span>
            </span>
            <div>
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Google Trends &ldquo;Reviews&rdquo; Opportunity Radar
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Scans live Google Trends RSS, Google Suggest &ldquo;reviews&rdquo; queries, Google News, and trending launches—resolving canonical URLs &amp; volumes for 1-click Gemini AI publishing.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span className="px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-semibold">
              {newCount} New Opportunities
            </span>
            <span className="px-2.5 py-1 rounded-full border border-light-outline-variant text-light-on-surface-variant">
              {items.length} Total Scanned
            </span>
            {pendingFilteredCount > 0 && !batchState?.running && (
              <button
                type="button"
                disabled={scanning || Boolean(addingId)}
                onClick={handleAddAllWithAi}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#047857] text-white hover:opacity-95 disabled:opacity-60 font-label text-label-sm shadow-sm transition-opacity"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  auto_awesome
                </span>
                <span>Add All New with AI ({pendingFilteredCount})</span>
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleScanTrends} className="grid grid-cols-1 md:grid-cols-12 gap-gutter-sm">
          <div className="md:col-span-2 flex flex-col gap-1">
            <label htmlFor="radar-geo" className="font-label text-label-sm text-light-on-surface-variant">
              Region (Geo)
            </label>
            <select
              id="radar-geo"
              value={geo}
              onChange={(e) => setGeo(e.target.value)}
              className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm"
            >
              {RADAR_GEOS.map((g) => (
                <option key={g.code} value={g.code}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex flex-col gap-1">
            <label htmlFor="radar-timeframe" className="font-label text-label-sm text-light-on-surface-variant">
              Timeframe
            </label>
            <select
              id="radar-timeframe"
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value as RadarTimeframeId)}
              className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm"
            >
              {RADAR_TIMEFRAMES.map((tf) => (
                <option key={tf.id} value={tf.id}>
                  {tf.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex flex-col gap-1">
            <label htmlFor="radar-focus" className="font-label text-label-sm text-light-on-surface-variant">
              Category Focus
            </label>
            <select
              id="radar-focus"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm"
            >
              {RADAR_FOCUSES.map((f) => (
                <option key={f.slug} value={f.slug}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex flex-col gap-1">
            <label htmlFor="radar-seed" className="font-label text-label-sm text-light-on-surface-variant">
              Custom Keyword (Optional)
            </label>
            <input
              id="radar-seed"
              type="text"
              maxLength={80}
              value={customQuery}
              onChange={(e) => setCustomQuery(e.target.value)}
              placeholder='e.g. "ai video" or "shopify"'
              className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-sm focus:border-light-primary focus:outline-none"
            />
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={scanning || Boolean(batchState?.running)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-60 font-label text-label-md shadow-sm transition-colors whitespace-nowrap"
            >
              <span
                className={`material-symbols-outlined text-[18px] ${scanning ? 'animate-spin' : ''}`}
                aria-hidden="true"
              >
                {scanning ? 'progress_activity' : 'travel_explore'}
              </span>
              <span>{scanning ? 'Scanning...' : 'Scan Trends'}</span>
            </button>
          </div>
        </form>

        {signalStats && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-light-outline-variant/60 font-mono text-[11px] text-light-on-surface-variant">
            <span className="px-2 py-0.5 rounded bg-light-surface-container-low border border-light-outline-variant">
              Trends RSS: {signalStats.googleTrendsRssCount}
            </span>
            <span className="px-2 py-0.5 rounded bg-light-surface-container-low border border-light-outline-variant">
              Google Suggest: {signalStats.googleSuggestCount}
            </span>
            <span className="px-2 py-0.5 rounded bg-light-surface-container-low border border-light-outline-variant">
              News Reviews: {signalStats.googleNewsCount}
            </span>
            <span className="px-2 py-0.5 rounded bg-light-surface-container-low border border-light-outline-variant">
              Tech Launches: {signalStats.hnTrendingCount}
            </span>
            <span className="px-2 py-0.5 rounded bg-light-surface-container-low border border-light-outline-variant">
              Window: {signalStats.timeframeLabel}
            </span>
            <span className="px-2 py-0.5 rounded bg-light-primary/10 text-light-primary">
              Analyzer: {signalStats.modelUsed}
            </span>
          </div>
        )}

        {batchState?.running && (
          <div className="p-gutter-sm rounded border border-[#047857]/35 bg-[#ECFDF5] flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-label text-label-sm text-[#047857]">
                <span className="material-symbols-outlined text-[18px] animate-spin" aria-hidden="true">
                  progress_activity
                </span>
                <span>
                  Publishing {Math.min(batchState.done + 1, batchState.total)} of {batchState.total}:{' '}
                  <strong>{batchState.currentBrand}</strong>
                </span>
                <span className="font-mono text-[11px]">
                  ({batchState.added} added{batchState.failed > 0 ? ` · ${batchState.failed} failed` : ''})
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  batchCancelRef.current = true;
                }}
                className="px-3 py-1 rounded border border-light-error/50 bg-white text-light-error hover:bg-light-error/10 font-label text-label-sm"
              >
                Stop Batch
              </button>
            </div>
            <div className="w-full h-1.5 rounded-full bg-white/80 overflow-hidden">
              <div
                className="h-full bg-[#047857] transition-all duration-300"
                style={{ width: `${Math.round((batchState.done / Math.max(1, batchState.total)) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {error && (
          <div className="p-gutter-sm rounded border border-light-error bg-light-error-container text-light-on-error-container font-body text-body-sm">
            {error}
          </div>
        )}
      </section>

      {/* Filter & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <input
            type="search"
            value={filterText}
            onChange={(e) => {
              setFilterText(e.target.value);
              setPage(1);
            }}
            placeholder="Filter scanned topics or domains..."
            className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 text-body-sm min-w-[220px]"
          />

          <div className="inline-flex rounded border border-light-outline-variant overflow-hidden">
            {(
              [
                { id: 'all', label: `All (${items.length})` },
                { id: 'new', label: `New (${newCount})` },
                { id: 'added', label: `Live (${items.length - newCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setStatusFilter(opt.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 font-label text-label-sm ${
                  statusFilter === opt.id
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-lowest text-light-on-surface-variant'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <select
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value as typeof sortBy);
            setPage(1);
          }}
          aria-label="Sort Radar results"
          className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 font-label text-label-sm"
        >
          <option value="opportunity">Sort: Highest Opportunity Score</option>
          <option value="volume">Sort: Highest Search Volume</option>
          <option value="latest">Sort: Latest Scanned</option>
        </select>
      </div>

      {/* Results Table / Cards */}
      {loadingInitial ? (
        <div className="p-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-lowest font-body text-body-sm text-light-on-surface-variant">
          Loading saved Radar trends from D1...
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-gutter-xl rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-lowest text-center flex flex-col items-center gap-gutter-sm">
          <span className="material-symbols-outlined text-[32px] text-light-primary" aria-hidden="true">
            radar
          </span>
          <h3 className="font-headline text-headline-sm text-light-on-surface">
            {items.length === 0 ? 'No Radar scans saved yet' : 'No scanned topics match your filter'}
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant max-w-md">
            {items.length === 0
              ? 'Click "Scan Google Trends" above to pull live trending review opportunities with volume, canonical URLs, and 1-click AI publishing.'
              : 'Reset filters or run a fresh Google Trends scan with a different geo or niche focus.'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-gutter-md">
          <div className="overflow-x-auto rounded-md border border-light-outline-variant bg-light-surface-container-lowest shadow-card">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-label-sm">Opportunity</th>
                  <th className="px-4 py-3 font-label text-label-sm">Trending Topic &amp; Target URL</th>
                  <th className="px-4 py-3 font-label text-label-sm">Volume &amp; Signal</th>
                  <th className="px-4 py-3 font-label text-label-sm text-right">1-Click Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {pagination.items.map((item) => {
                  const isAdded = item.status === 'added' || Boolean(item.alreadyIndexed);
                  const liveUrl = item.generatedReviewUrl || item.existingReviewUrl;
                  const catLabel =
                    CATEGORIES.find((c) => c.slug === item.category)?.shortName || item.category;
                  const tfMeta = resolveRadarTimeframe(item.timeframe);
                  const trendsExploreUrl = `https://trends.google.com/trends/explore?date=${encodeURIComponent(
                    tfMeta.id
                  )}&q=${encodeURIComponent(item.topic)}&geo=${encodeURIComponent(item.geo)}`;
                  const isBusy = addingId === item.id;

                  return (
                    <tr key={item.id} className="align-top">
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-mono text-mono-sm font-bold ${
                              item.opportunityScore >= 85
                                ? 'bg-light-secondary-container text-light-on-secondary-container'
                                : 'bg-light-primary/12 text-light-primary'
                            }`}
                          >
                            {item.opportunityScore}/100
                          </span>
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded border border-light-outline-variant text-light-on-surface-variant">
                            {catLabel}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 max-w-md">
                        <div className="flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-headline text-label-lg font-semibold text-light-on-surface">
                              {item.brandName}
                            </span>
                            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-light-surface-container-low text-light-primary">
                              &ldquo;{item.topic}&rdquo;
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                            <a
                              href={item.targetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-light-primary hover:underline font-medium"
                            >
                              {item.targetUrl} ↗
                            </a>
                            <a
                              href={trendsExploreUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-light-on-surface-variant hover:text-light-primary hover:underline"
                            >
                              Google Trends ↗
                            </a>
                            {item.sourceUrl && (
                              <a
                                href={item.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-light-on-surface-variant hover:text-light-primary hover:underline"
                              >
                                Source ↗
                              </a>
                            )}
                          </div>

                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {item.whyTrending}
                          </p>

                          {rowError[item.id] && (
                            <p className="font-body text-[12px] text-light-error">
                              {rowError[item.id]}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <span className="font-mono text-mono-md font-semibold text-light-on-surface">
                            {item.searchVolume}
                          </span>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-light-secondary-container/70 text-light-on-secondary-container font-mono text-[11px]">
                            {item.trendVelocity}
                          </span>
                          <span className="font-mono text-[10px] text-light-on-surface-variant">
                            {item.sourceSignal} · {item.geo} · {tfMeta.shortLabel}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex flex-col items-end gap-1.5">
                          {isAdded && liveUrl ? (
                            <div className="flex items-center gap-1.5">
                              <a
                                href={liveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#059669] text-white font-label text-label-sm hover:opacity-90"
                              >
                                Live ✓ View ↗
                              </a>
                              <button
                                type="button"
                                disabled={Boolean(addingId)}
                                onClick={() =>
                                  handleOneClickAddWithAi(item, { autoSave: true, overwrite: true })
                                }
                                title="Re-generate and refresh with Gemini AI"
                                className="px-2.5 py-1.5 rounded border border-light-outline-variant font-label text-[11px] hover:border-light-primary disabled:opacity-50"
                              >
                                {isBusy ? 'Updating...' : 'Refresh AI'}
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={Boolean(addingId)}
                                onClick={() => handleOneClickAddWithAi(item, { autoSave: true })}
                                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-60 font-label text-label-sm shadow-sm transition-colors"
                              >
                                <span
                                  className={`material-symbols-outlined text-[16px] ${
                                    isBusy ? 'animate-spin' : ''
                                  }`}
                                  aria-hidden="true"
                                >
                                  {isBusy ? 'progress_activity' : 'auto_awesome'}
                                </span>
                                <span>{isBusy ? 'Adding...' : 'Add with AI'}</span>
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(addingId)}
                                onClick={() => handleOneClickAddWithAi(item, { autoSave: false })}
                                title="Generate AI draft & edit before publishing"
                                className="px-2.5 py-1.5 rounded border border-light-outline-variant font-label text-label-sm hover:border-light-primary disabled:opacity-50"
                              >
                                Draft
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(addingId)}
                                onClick={() => handleDismiss(item.id)}
                                title="Dismiss suggestion"
                                className="px-2 py-1.5 rounded border border-light-outline-variant text-light-on-surface-variant hover:text-light-error hover:border-light-error font-label text-label-sm"
                              >
                                ✕
                              </button>
                            </div>
                          )}
                          <span className="font-mono text-[10px] text-light-on-surface-variant">
                            Scanned {item.scannedAt}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <PaginationBar
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            startIndex={pagination.startIndex}
            endIndex={pagination.endIndex}
            itemLabel="trending URLs"
            onPageChange={(next) => setPage(next)}
          />
        </div>
      )}
    </div>
  );
}
