// Open/closed arrow for a <details> whose <summary> is laid out with flex,
// which drops the browser's own arrow. The <details> needs `group`.
export function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-muted transition-transform group-open:rotate-180">
      <path d="M4 6l4 4 4-4" />
    </svg>
  )
}
