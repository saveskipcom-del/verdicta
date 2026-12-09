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
        <rect x="1" y="1" width="34" height="34" rx="10" fill="#1D43D8" />
        <path
          d="M10.5 14.5L16.5 23L25.5 11.5"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="26" cy="25" r="3.4" fill="#00C471" />
      </svg>

      <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
        <span
          className={`font-headline ${titleSize} tracking-tight font-extrabold text-light-on-surface`}
        >
          Verdicta
        </span>
        {showTag && (
          <span className="font-label text-[11px] font-bold tracking-tight text-[#047857] leading-none">
            reviews
          </span>
        )}
      </span>
    </span>
  );
}
