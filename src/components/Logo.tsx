/*
 * arcma mark: one thick quarter-arc that rises and ends in an orange dot,
 * a trajectory. Ink follows the theme (currentColor); the dot is the accent.
 */
type Props = {
  size?: number;
  className?: string;
  /** Kept for API compatibility with older call sites; no longer used. */
  withGlow?: boolean;
  animated?: boolean;
};

export default function Logo({ size = 36, className = "" }: Props) {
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
      <path d="M 8 42 A 34 34 0 0 1 42 8" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
      <circle cx="42" cy="8" r="6" fill="#FF4F00" />
    </svg>
  );
}
