'use client';

import { useState } from 'react';

interface EditorialImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function EditorialImage({ src, alt, className = '', fallbackLabel }: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-light-surface-container-low text-light-on-surface-variant p-gutter-md ${className}`}
      >
        <span className="material-symbols-outlined text-[28px] text-light-primary mb-1" aria-hidden="true">
          analytics
        </span>
        <span className="font-mono text-mono-sm text-center">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
