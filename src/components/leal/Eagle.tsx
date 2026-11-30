export function Eagle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" fill="currentColor">
      <path d="M32 8c-3 0-5.5 2-6.5 4.8L20 10 4 14l10 4-8 4 12 1-6 6 12-3-2 8 6-4 2 10 4-8 4 8 2-10 6 4-2-8 12 3-6-6 12-1-8-4 10-4-16-4-5.5 2.8C37.5 10 35 8 32 8Zm-2.5 6.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3ZM32 19l3 2-3 3-3-3 3-2Z" />
      <path d="M26 44h12l-2 12h-8l-2-12Z" opacity=".6" />
    </svg>
  );
}
