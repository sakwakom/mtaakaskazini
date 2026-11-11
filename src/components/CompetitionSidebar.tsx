/**
 * CompetitionSidebar.tsx
 * The list of every competition covered, grouped by sport (football, rugby, basketball, then the
 * rest) and, inside each sport, in the Livescore order set on the competition (1 first), then by
 * name. Each links to its page on /livescores. The open competition is green with white text. A
 * link at the top returns to the day's matches.
 */
import Link from 'next/link'
import type { CompetitionLite } from '@/lib/competitionData'

const rank = (s: string) =>
  /^football/i.test(s) ? 0 : /rugby/i.test(s) ? 1 : /basket/i.test(s) ? 2 : 3

export function CompetitionSidebar({
  items,
  activeId,
}: {
  items: CompetitionLite[]
  activeId?: number
}) {
  const sorted = [...items].sort(
    (a, b) =>
      rank(a.sport) - rank(b.sport) ||
      a.sport.localeCompare(b.sport) ||
      (a.order ?? 9999) - (b.order ?? 9999) ||
      a.name.localeCompare(b.name),
  )
  const bySport = sorted.reduce<Record<string, CompetitionLite[]>>(
    (g, c) => ((g[c.sport] ||= []).push(c), g),
    {},
  )
  const row = (on: boolean) =>
    `block border-l-4 px-3 py-2 text-sm ${on ? 'border-accent bg-ink font-bold text-white' : 'border-transparent hover:bg-neutral-100'}`

  return (
    <nav
      aria-label="Competitions"
      className="max-h-80 overflow-y-auto lg:max-h-none lg:overflow-visible"
    >
      <Link href="/livescores" prefetch={false} className={row(!activeId)}>
        All matches
      </Link>
      {Object.entries(bySport).map(([sport, list]) => (
        <section key={sport} className="mt-4">
          <h2 className="kicker mb-1 border-b border-ink pb-1">{sport}</h2>
          {list.map((c) => (
            <Link
              key={c.id}
              href={`/livescores?c=${c.id}`}
              prefetch={false}
              aria-current={c.id === activeId ? 'page' : undefined}
              className={row(c.id === activeId)}
            >
              {c.name}
              {c.country && (
                <span
                  className={`kicker block ${c.id === activeId ? 'text-white/70' : 'text-neutral-500'}`}
                >
                  {c.country}
                </span>
              )}
            </Link>
          ))}
        </section>
      ))}
    </nav>
  )
}
