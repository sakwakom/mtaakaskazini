/**
 * AssistIcon.tsx: small icon for an assist, by sport.
 * Football: a boot.
 * Basketball and rugby: the ball with a curved pass arrow beneath it.
 * Hockey: a puck with a curved pass arrow beneath it.
 * Decorative; the label beside it says "Assist".
 */
type Kind = 'football' | 'rugby' | 'basketball' | 'hockey' | 'other' | null

export function AssistIcon({ kind, className = 'h-4 w-4' }: { kind: Kind; className?: string }) {
  const p = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true,
  }

  const arrow = <path d="M4 18c4 3 12 3 16 0M17 16.5l3 1.4-1.2 2.9" />

  if (kind === 'basketball') {
    return (
      <svg {...p}>
        <circle cx="12" cy="8" r="5.5" />
        <path d="M6.5 8h11M12 2.5v11" />
        {arrow}
      </svg>
    )
  }

  if (kind === 'rugby') {
    return (
      <svg {...p}>
        <ellipse cx="12" cy="8" rx="7" ry="4" transform="rotate(-25 12 8)" />
        <path d="M9.5 9.5l5-3" />
        {arrow}
      </svg>
    )
  }

  if (kind === 'hockey') {
    return (
      <svg {...p}>
        <ellipse cx="12" cy="8" rx="4.5" ry="2.5" />
        {arrow}
      </svg>
    )
  }

  return (
    <svg {...p}>
      <path d="M3 16V8h5l2 3 6 1c3 .5 5 2 5 4v1H3z" />
      <path d="M7 17v2M12 17v2M17 17v2" />
    </svg>
  )
}
