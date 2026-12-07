export function LeafMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path d="M9 23c0-8 5-13 14-14 0 8-4 13-12 14" className="fill-primary-fg" />
      <path d="M9 23c3-4 6-7 10-9" className="stroke-primary" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  )
}
