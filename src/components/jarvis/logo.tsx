export function JarvisLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" fill="none">
      <circle cx="32" cy="32" r="26" stroke="currentColor" strokeWidth="2" opacity="0.35" />
      <path
        d="M32 10a22 22 0 0 1 19 11M54 32a22 22 0 0 1-11 19M32 54a22 22 0 0 1-19-11M10 32a22 22 0 0 1 11-19"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="32" cy="32" r="9" stroke="currentColor" strokeWidth="3" />
      <circle cx="32" cy="32" r="3" fill="currentColor" />
    </svg>
  );
}
