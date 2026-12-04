'use client';

import Link from 'next/link';

function getVisiblePageTokens(current: number, total: number): Array<number | 'ellipsis-left' | 'ellipsis-right'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const tokens: Array<number | 'ellipsis-left' | 'ellipsis-right'> = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) tokens.push('ellipsis-left');
  for (let p = left; p <= right; p += 1) {
    tokens.push(p);
  }
  if (right < total - 1) tokens.push('ellipsis-right');
  tokens.push(total);
  return tokens;
}

interface PaginationBarProps {
  page: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  itemLabel?: string;
  pageSize?: number;
  pageSizeOptions?: number[];
  onPageSizeChange?: (nextSize: number) => void;
  onPageChange?: (nextPage: number) => void;
  basePath?: string;
  queryParams?: Record<string, string>;
  compact?: boolean;
}

/**
 * Clean, responsive pagination bar supporting both interactive callbacks and SSR <Link> URLs.
 */
export function PaginationBar({
  page,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  itemLabel = 'items',
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  onPageChange,
  basePath,
  queryParams,
  compact = false,
}: PaginationBarProps) {
  const buildLinkHref = (targetPage: number): string | null => {
    if (!basePath) return null;
    const params = new URLSearchParams();
    if (queryParams) {
      for (const [k, v] of Object.entries(queryParams)) {
        if (v) params.set(k, v);
      }
    }
    if (targetPage > 1) params.set('page', String(targetPage));
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const showPages = totalPages > 1;
  const showSizePicker = Boolean(pageSize && pageSizeOptions && onPageSizeChange && totalItems > (pageSizeOptions[0] ?? 12));
  if (!showPages && !showSizePicker) return null;

  const tokens = getVisiblePageTokens(page, totalPages);

  function renderNavButton(
    label: string,
    targetPage: number,
    disabled: boolean,
    icon?: string
  ) {
    const baseCls = `inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border font-label text-label-sm transition-colors ${
      disabled
        ? 'border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-light-outline dark:text-dark-outline opacity-50 pointer-events-none'
        : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary hover:text-light-primary'
    }`;

    const targetHref = buildLinkHref(targetPage);
    if (targetHref && !disabled) {
      return (
        <Link href={targetHref} className={baseCls}>
          {icon === 'chevron_left' && (
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {icon}
            </span>
          )}
          <span>{label}</span>
          {icon === 'chevron_right' && (
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {icon}
            </span>
          )}
        </Link>
      );
    }

    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => onPageChange?.(targetPage)}
        className={baseCls}
      >
        {icon === 'chevron_left' && (
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            {icon}
          </span>
        )}
        <span>{label}</span>
        {icon === 'chevron_right' && (
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            {icon}
          </span>
        )}
      </button>
    );
  }

  return (
    <nav
      aria-label="Pagination"
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        compact ? 'pt-2' : 'pt-4 border-t border-light-outline-variant/80 dark:border-dark-outline-variant'
      }`}
    >
      <div className="flex flex-wrap items-center gap-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <span className="font-mono text-mono-sm tabular-nums">
          Showing <strong>{startIndex}–{endIndex}</strong> of{' '}
          <strong>{totalItems.toLocaleString()}</strong> {itemLabel}
        </span>

        {showSizePicker && pageSizeOptions && onPageSizeChange && pageSize && (
          <label className="inline-flex items-center gap-1.5 font-label text-label-sm">
            <span>Per page:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label="Items per page"
              className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-2 py-1 text-label-sm focus:border-light-primary focus:outline-none"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {showPages && (
        <div className="flex flex-wrap items-center gap-1.5">
          {renderNavButton('Prev', Math.max(1, page - 1), page <= 1, 'chevron_left')}

          <div className="flex items-center gap-1">
            {tokens.map((tok) => {
              if (typeof tok !== 'number') {
                return (
                  <span
                    key={tok}
                    className="px-1.5 font-mono text-mono-sm text-light-outline select-none"
                    aria-hidden="true"
                  >
                    …
                  </span>
                );
              }

              const active = tok === page;
              const pageCls = `min-w-[34px] h-[34px] px-2 rounded-lg border inline-flex items-center justify-center font-mono text-label-sm tabular-nums transition-colors ${
                active
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary shadow-sm font-semibold'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary hover:text-light-primary'
              }`;

              const pageHref = buildLinkHref(tok);
              if (pageHref) {
                return (
                  <Link
                    key={tok}
                    href={pageHref}
                    aria-current={active ? 'page' : undefined}
                    className={pageCls}
                  >
                    {tok}
                  </Link>
                );
              }

              return (
                <button
                  key={tok}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onPageChange?.(tok)}
                  className={pageCls}
                >
                  {tok}
                </button>
              );
            })}
          </div>

          {renderNavButton('Next', Math.min(totalPages, page + 1), page >= totalPages, 'chevron_right')}
        </div>
      )}
    </nav>
  );
}
