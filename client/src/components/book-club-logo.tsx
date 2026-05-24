interface BookClubLogoProps {
  size?: number;
  className?: string;
}

export function BookClubLogo({ size = 32, className }: BookClubLogoProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      width={size}
      height={size}
      fill="none"
      aria-label="Book Club"
      className={className}
    >
      {/* Open book shape */}
      <rect x="4" y="8" width="14" height="22" rx="2" fill="hsl(36, 95%, 50%)" />
      <rect x="22" y="8" width="14" height="22" rx="2" fill="hsl(30, 90%, 48%)" />
      {/* Spine */}
      <rect x="18" y="6" width="4" height="26" rx="1" fill="hsl(24, 85%, 42%)" />
      {/* Page lines left */}
      <line x1="7" y1="14" x2="15" y2="14" stroke="white" strokeWidth="1" strokeOpacity="0.5" strokeLinecap="round" />
      <line x1="7" y1="18" x2="15" y2="18" stroke="white" strokeWidth="1" strokeOpacity="0.5" strokeLinecap="round" />
      <line x1="7" y1="22" x2="13" y2="22" stroke="white" strokeWidth="1" strokeOpacity="0.5" strokeLinecap="round" />
      {/* Page lines right */}
      <line x1="25" y1="14" x2="33" y2="14" stroke="white" strokeWidth="1" strokeOpacity="0.5" strokeLinecap="round" />
      <line x1="25" y1="18" x2="33" y2="18" stroke="white" strokeWidth="1" strokeOpacity="0.5" strokeLinecap="round" />
      <line x1="25" y1="22" x2="31" y2="22" stroke="white" strokeWidth="1" strokeOpacity="0.5" strokeLinecap="round" />
      {/* Star on top */}
      <path d="M20 3l1.2 2.4 2.6.4-1.9 1.8.4 2.6L20 9l-2.3 1.2.4-2.6-1.9-1.8 2.6-.4L20 3z" fill="#16A34A" />
    </svg>
  );
}
