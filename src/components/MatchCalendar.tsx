/**
 * MatchCalendar.tsx
 * Pacer Dark Theme.
 */
import Link from 'next/link'

const DOW = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
const pad = (n: number) => String(n).padStart(2, '0')

function shiftMonth(month: string, by: number) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + by, 1))
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`
}

export function MatchCalendar({
  date,
  month,
  sport,
  days,
  today,
  open = false,
}: {
  date: string
  month: string
  sport?: string
  days: Set<string>
  today: string
  open?: boolean
}) {
  const [y, m] = month.split('-').map(Number)
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const cells: (string | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: count }, (_, i) => `${month}-${pad(i + 1)}`),
  ]
  while (cells.length % 7) cells.push(null)

  const sportQ = sport ? `&sport=${sport}` : '&sport=all'
  const dayHref = (d: string) => `/livescores?date=${d}${sportQ}`
  const monthHref = (mo: string) => `/livescores?date=${date}&month=${mo}${sportQ}`
  const label = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })

  return (
    <details open={open} className="relative shrink-0">
      <summary className="font-mono text-[11px] uppercase tracking-widest flex cursor-pointer list-none items-center gap-2 whitespace-nowrap border border-dotted border-white/30 px-4 py-2 text-white/60 transition-colors hover:border-white hover:text-white [&::-webkit-details-marker]:hidden">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        </svg>
        Jump to date
      </summary>

      <div className="absolute right-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] border border-dotted border-white/30 bg-[#101a14] p-4 text-white shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <Link
            href={monthHref(shiftMonth(month, -1))}
            className="px-2 py-1 text-lg leading-none text-white/40 transition-colors hover:text-white"
            aria-label="Previous month"
          >
            ‹
          </Link>
          <span className="font-mono text-[12px] font-bold uppercase tracking-widest">{label}</span>
          <Link
            href={monthHref(shiftMonth(month, 1))}
            className="px-2 py-1 text-lg leading-none text-white/40 transition-colors hover:text-white"
            aria-label="Next month"
          >
            ›
          </Link>
        </div>

        <div className="grid grid-cols-7 gap-y-1 text-center">
          {DOW.map((d) => (
            <span
              key={d}
              className="font-mono text-[9px] font-bold uppercase tracking-widest py-2 text-white/30"
            >
              {d}
            </span>
          ))}
          {cells.map((d, i) => {
            if (!d) return <span key={`b${i}`} />
            const has = days.has(d)
            const selected = d === date
            const isToday = d === today

            const cls = [
              'relative mx-auto flex h-8 w-8 items-center justify-center font-mono text-[12px] transition-colors',
              selected
                ? 'bg-[#83c68e] font-bold text-[#101a14]'
                : isToday
                  ? 'font-bold text-[#83c68e] border border-dotted border-[#83c68e]'
                  : has
                    ? 'font-bold text-white hover:bg-white/10'
                    : 'text-white/20 hover:bg-white/5',
            ].join(' ')

            return (
              <Link
                key={d}
                href={dayHref(d)}
                className={cls}
                aria-current={selected ? 'date' : undefined}
                aria-label={`${d}${has ? ', has matches' : ''}`}
              >
                {Number(d.slice(8))}
                {has && (
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-1 h-1 w-1 rounded-full ${selected ? 'bg-[#101a14]' : 'bg-[#83c68e]'}`}
                  />
                )}
              </Link>
            )
          })}
        </div>

        <div className="mt-4 border-t border-dotted border-white/15 pt-4 text-center">
          <Link
            href={`/livescores?date=${today}${sportQ}`}
            className="font-mono text-[11px] uppercase tracking-widest font-bold text-[#83c68e] hover:underline"
          >
            Jump to today
          </Link>
        </div>
      </div>
    </details>
  )
}
