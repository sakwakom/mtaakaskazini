/**
 * Wordmark.tsx
 * The text logo: KASKAZINI in the brand blue. Pass a size class, e.g. "text-3xl md:text-4xl".
 */
export function Wordmark({ className = '' }: { className?: string }) {
  return <span className={`headline text-accent ${className}`}>KASKAZINI</span>
}
