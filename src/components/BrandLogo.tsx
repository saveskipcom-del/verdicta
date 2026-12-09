interface BrandLogoProps {
  size?: 'sm' | 'md';
  showTag?: boolean;
}

export function BrandLogo({ size = 'md', showTag = true }: BrandLogoProps) {
  const iconDims = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const titleSize = size === 'sm' ? 'text-[17px]' : 'text-[19px]';

  return (
    <span className="inline-flex items-center gap-2 shrink-0 select-none">
      <svg
        viewBox="0 0 36 36"
        className={`${iconDims} shrink-0 drop-shadow-sm`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="verdicta-badge-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2548E8" />
            <stop offset="100%" stopColor="#1B38B8" />
          </linearGradient>
        </defs>
        <rect width="36" height="36" rx="9" fill="url(#verdicta-badge-grad)" />
        <path
          d="M9.5 14.5L16.2 24.5L26.5 11.5"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="27.5" cy="25.5" r="4" fill="#10B981" stroke="#1B38B8" strokeWidth="1.5" />
      </svg>

      <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
        <span
          className={`font-headline ${titleSize} tracking-tight font-extrabold text-light-on-surface`}
        >
          Verdicta
        </span>
        {showTag && (
          <>
            <span className="text-light-outline font-normal text-sm" aria-hidden="true">
              -
            </span>
            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-[#ECFDF5] border border-emerald-200/90 font-label text-[11px] font-bold tracking-wide text-[#047857] leading-none">
              Reviews
            </span>
          </>
        )}
      </span>
    </span>
  );
}
