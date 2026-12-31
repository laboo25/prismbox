export interface AppIconProps {
  size?: number;
  className?: string;
}

/**
 * Modern minimal flat 2027-style PrismBox vector brand icon.
 * Mirrors /prismbox/assets/prismbox-icon.svg.
 */
export function AppIcon({ size = 20, className = '' }: AppIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="256" height="256" rx="60" fill="#0E131B" />
      <rect x="44" y="44" width="124" height="124" rx="30" fill="#2563EB" />
      <rect x="88" y="88" width="124" height="124" rx="30" fill="#F8FAFC" />
      <path d="M126 130H174V146H158L150 156L142 146H126V130Z" fill="#0E131B" />
      <rect x="126" y="166" width="48" height="14" rx="7" fill="#2563EB" />
    </svg>
  );
}
