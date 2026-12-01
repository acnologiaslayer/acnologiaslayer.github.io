/*
 * arcma mark: one thick quarter-arc that rises and ends in an orange dot,
 * a trajectory. Ink follows the theme (currentColor); the dot is the accent.
 */
type Props = {
  size?: number;
  className?: string;
  /** Kept for API compatibility with older call sites; no longer used. */
  withGlow?: boolean;
  /** Draw the arc in and pop the dot on mount. */
  animated?: boolean;
};

export default function Logo({ size = 36, className = "", animated = false }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      role="img"
      aria-label="arcma"
    >
      <path d="M 8 42 A 34 34 0 0 1 42 8" pathLength={1} className={animated ? "logo-arc" : undefined} stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
      <circle cx="42" cy="8" r="6" className={animated ? "logo-dot" : undefined} fill="#FF4F00" />
    </svg>
  );
}
