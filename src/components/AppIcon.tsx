export interface AppIconProps {
  size?: number;
  className?: string;
}

/**
 * Modern minimal flat 2027-style PrismBox app icon.
 * Matches the cropped, transparent-corner PNG & ICO embedded in the Windows EXE.
 */
export function AppIcon({ size = 20, className = '' }: AppIconProps) {
  return (
    <img
      src="/prismbox-icon.png"
      width={size}
      height={size}
      alt="PrismBox"
      draggable={false}
      className={`select-none object-contain ${className}`}
    />
  );
}
