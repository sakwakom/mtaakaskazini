/**
 * MatchCalendar.tsx
 * The "Jump to date" button and its month calendar pop-over for the livescores page.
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
  date: string // selected day, YYYY-MM-DD
  month: string // month shown, YYYY-MM
  sport?: string
  days: Set<string> // days of that month with matches
  today: string
  open?: boolean
}) {
  const [y, m] = month.split('-').map(Number)
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7 // Monday first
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
      <summary className="kicker flex cursor-pointer list-none items-center gap-2 whitespace-nowrap rounded-sm border border-rule px-4 py-2 text-neutral-600 transition-colors hover:border-ink hover:text-text dark:text-neutral-300 dark:hover:border-emerald-600 dark:hover:text-white [&::-webkit-details-marker]:hidden">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 10h18M8 3v4M16 3v4" />
        </svg>
        Jump to date
      </summary>

      {/* Using global theme tokens so it inherits dark mode perfectly */}
      <div className="absolute right-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-sm border border-rule bg-paper p-4 text-text shadow-xl dark:bg-[#0b1410]">
        <div className="mb-4 flex items-center justify-between">
          <Link
            href={monthHref(shiftMonth(month, -1))}
            className="rounded-sm px-2 py-1 text-lg leading-none text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-accent dark:hover:bg-neutral-800"
            aria-label="Previous month"
          >
            ‹
          </Link>
          <span className="text-sm font-bold">{label}</span>
          <Link
            href={monthHref(shiftMonth(month, 1))}
            className="rounded-sm px-2 py-1 text-lg leading-none text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-accent dark:hover:bg-neutral-800"
            aria-label="Next month"
          >
            ›
          </Link>
        </div>

        <div className="grid grid-cols-7 gap-y-1 text-center">
          {DOW.map((d) => (
            <span
              key={d}
              className="kicker py-1 text-[10px] font-bold uppercase tracking-widest text-neutral-500"
            >
              {d}
            </span>
          ))}
          {cells.map((d, i) => {
            if (!d) return <span key={`b${i}`} />
            const has = days.has(d)
            const selected = d === date
            const isToday = d === today

            // Rule #15: High contrast for selected vs hover states
            const cls = [
              'relative mx-auto flex h-8 w-8 items-center justify-center rounded-sm text-[13px] transition-colors',
              selected
                ? 'bg-accent font-bold text-white shadow-sm'
                : isToday
                  ? 'font-bold text-accent ring-1 ring-accent'
                  : has
                    ? 'font-bold text-text hover:bg-neutral-100 dark:hover:bg-neutral-800'
                    : 'text-neutral-400 hover:bg-neutral-100 dark:text-neutral-600 dark:hover:bg-neutral-800',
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
                    className={`absolute bottom-1 h-1 w-1 rounded-full ${selected ? 'bg-white' : 'bg-accent'}`}
                  />
                )}
              </Link>
            )
          })}
        </div>

        <div className="mt-4 border-t border-rule pt-3 text-center">
          <Link
            href={`/livescores?date=${today}${sportQ}`}
            className="kicker font-bold text-accent hover:underline"
          >
            Jump to today
          </Link>
        </div>
      </div>
    </details>
  )
}
