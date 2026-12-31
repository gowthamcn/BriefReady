interface BrandLogoProps {
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Document-inspired BriefReady symbol paired with the text wordmark.
 * Intentionally excludes any circular R mark or registered trademark symbol.
 */
export function BriefDocumentSymbol({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';

  return (
    <svg
      viewBox="0 0 36 36"
      className={`${iconSize} shrink-0`}
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="3"
        y="4"
        width="24"
        height="28"
        rx="6"
        transform="rotate(-6 3 4)"
        fill="#E9EFFF"
        stroke="#BFD3FA"
        strokeWidth="1.2"
      />
      <rect x="8" y="4" width="23" height="28" rx="6" fill="#2457E6" />
      <path
        d="M23 4H25C28.3137 4 31 6.68629 31 10V12H25C23.8954 12 23 11.1046 23 10V4Z"
        fill="#FFB45C"
      />
      <rect x="13" y="14" width="12" height="2.4" rx="1.2" fill="#FFFFFF" />
      <rect x="13" y="19.5" width="9" height="2.4" rx="1.2" fill="#FFFFFF" fillOpacity="0.84" />
      <circle cx="15" cy="26" r="2.2" fill="#A8DFC8" />
      <rect x="19" y="24.8" width="6.5" height="2.4" rx="1.2" fill="#FFFFFF" fillOpacity="0.72" />
    </svg>
  );
}

export function BrandLogo({ onClick, size = 'md' }: BrandLogoProps) {
  const textSize = size === 'sm' ? 'text-[17px]' : size === 'lg' ? 'text-[22px]' : 'text-[19px]';

  const content = (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <BriefDocumentSymbol size={size} />
      <span
        className={`${textSize} font-bold tracking-[-0.03em] text-[#26364A]`}
        style={{ fontFamily: 'var(--font-display)' }}
      >
        BriefReady
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center focus-visible:outline-2 focus-visible:outline-[#2457E6] rounded-lg"
        aria-label="BriefReady Home"
      >
        {content}
      </button>
    );
  }

  return content;
}
