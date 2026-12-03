'use client';

import { useState } from 'react';
import { getTrustScoreMeta } from '@/data/reviews';

interface TrustStarsProps {
  rating: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  showScore?: boolean;
}

const SIZE_CLASSES = {
  xs: { box: 'w-4 h-4 rounded-[2px]', icon: 11 },
  sm: { box: 'w-5 h-5 rounded-[3px]', icon: 14 },
  md: { box: 'w-6 h-6 rounded-[3px]', icon: 16 },
  lg: { box: 'w-7 h-7 rounded-[4px]', icon: 19 },
};

export function TrustStars({
  rating,
  size = 'sm',
  showLabel = false,
  showScore = false,
}: TrustStarsProps) {
  const safeRating = Math.min(5, Math.max(0, Number(rating) || 0));
  const fullStars = Math.round(safeRating);
  const meta = getTrustScoreMeta(safeRating);
  const dims = SIZE_CLASSES[size];

  return (
    <div
      className="inline-flex items-center gap-1.5"
      aria-label={`TrustScore ${safeRating.toFixed(1)} out of 5 (${meta.label})`}
    >
      <div className="inline-flex items-center gap-0.5">
        {[0, 1, 2, 3, 4].map((idx) => {
          const active = idx < fullStars;
          return (
            <span
              key={idx}
              className={`inline-flex items-center justify-center ${dims.box}`}
              style={{
                backgroundColor: active ? meta.colorHex : '#DCDCE6',
              }}
            >
              <svg
                width={dims.icon}
                height={dims.icon}
                viewBox="0 0 24 24"
                fill="#FFFFFF"
                aria-hidden="true"
              >
                <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
              </svg>
            </span>
          );
        })}
      </div>
      {(showLabel || showScore) && (
        <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
          {showLabel ? meta.label : ''}
          {showLabel && showScore ? ' · ' : ''}
          {showScore ? `${safeRating.toFixed(1)}` : ''}
        </span>
      )}
    </div>
  );
}

interface InteractiveStarPickerProps {
  value: number;
  onChange: (val: number) => void;
}

const STAR_LABELS: Record<number, string> = {
  1: '1 — Bad',
  2: '2 — Poor',
  3: '3 — Average',
  4: '4 — Great',
  5: '5 — Excellent',
};

export function InteractiveStarPicker({ value, onChange }: InteractiveStarPickerProps) {
  const [hoverVal, setHoverVal] = useState<number | null>(null);
  const displayVal = hoverVal ?? value;
  const meta = getTrustScoreMeta(displayVal);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Select star rating">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= displayVal;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={Math.round(value) === star}
              aria-label={STAR_LABELS[star]}
              onMouseEnter={() => setHoverVal(star)}
              onMouseLeave={() => setHoverVal(null)}
              onClick={() => onChange(star)}
              className="w-8 h-8 rounded-[4px] inline-flex items-center justify-center transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-light-primary"
              style={{
                backgroundColor: filled ? meta.colorHex : '#DCDCE6',
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#FFFFFF" aria-hidden="true">
                <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
              </svg>
            </button>
          );
        })}
      </div>
      <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
        {STAR_LABELS[Math.round(displayVal)] || `${displayVal.toFixed(1)} ★`}
      </span>
    </div>
  );
}
