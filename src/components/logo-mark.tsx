export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <g stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
        <path d="M16 16V6M16 16l8.7 5M16 16l-8.7 5" opacity="0.7" />
        <circle cx="16" cy="5" r="2.75" />
        <circle cx="25.5" cy="21.5" r="2.75" />
        <circle cx="6.5" cy="21.5" r="2.75" />
      </g>
      <circle cx="16" cy="16" r="4.5" fill="currentColor" />
    </svg>
  );
}
