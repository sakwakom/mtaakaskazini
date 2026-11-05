/**
 * Wordmark.tsx
 * The Kaskazini Intel logo, as in the design: KASKAZINI in bold Space Grotesk, a small INTEL badge
 * beside it, and the tagline THE TRUE NORTH FOR INSIGHTS under both in spaced mono capitals. Pass
 * a size class for the name, e.g. "text-lg". tagline={false} hides the tagline. tone="light" forces
 * white text for dark backgrounds such as the green footer. Space Grotesk is loaded here, for the
 * logo only; the rest of the site keeps its own fonts.
 */
import { Space_Grotesk } from 'next/font/google'

const grotesk = Space_Grotesk({ weight: '700', subsets: ['latin'] })

export function Wordmark({
  className = 'text-lg',
  tagline = true,
  tone = 'auto',
}: {
  className?: string
  tagline?: boolean
  tone?: 'auto' | 'light'
}) {
  const light = tone === 'light'
  const text = light ? '#ffffff' : 'var(--ki-text, #111111)'
  const sub = light ? 'rgba(255,255,255,0.7)' : 'var(--ki-text-2, #555555)'
  return (
    <span className="inline-flex flex-col items-start leading-none">
      <span className="inline-flex items-center gap-2">
        <span
          className={`${grotesk.className} font-bold uppercase tracking-tight ${className}`}
          style={{ color: text }}
        >
          Kaskazini
        </span>
        <span
          className="rounded-[3px] px-1.5 py-[3px] font-mono text-[9px] font-bold uppercase leading-none tracking-[0.08em]"
          style={{
            background: light ? 'rgba(255,255,255,0.16)' : 'var(--ki-surface-highlight, #e5e7e5)',
            color: sub,
          }}
        >
          Intel
        </span>
      </span>
      {tagline && (
        <span
          className="mt-1.5 hidden font-mono text-[8.5px] font-bold uppercase tracking-[0.14em] sm:block"
          style={{ color: sub }}
        >
          The true north for insights
        </span>
      )}
    </span>
  )
}
