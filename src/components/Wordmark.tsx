/**
 * Wordmark.tsx
 * The Kaskazini Intel logo. KASKAZINI in Space Grotesk + INTEL as a lime-green pill badge.
 * The badge is always lime (#83c68e) with dark green text (#101a14) so it stays legible
 * on any canvas (dark green header, white footer, images, etc.).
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
  const text = light ? '#ffffff' : '#ffffff'
  const sub = light ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.5)'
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
          className="rounded-[2px] px-2 py-[4px] font-mono text-[9px] font-bold uppercase leading-none tracking-[0.08em]"
          style={{
            background: '#83c68e',
            color: '#101a14',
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
