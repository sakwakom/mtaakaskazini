/**
 * CompetitionSidebar.tsx
 * The list of every competition covered, grouped by sport, each linking to its page on
 * /livescores. The open competition is highlighted. A link at the top returns to today's matches.
 */
import Link from 'next/link'
import type { CompetitionLite } from '@/lib/competitionData'

export function CompetitionSidebar({
  items,
  activeId,
}: {
  items: CompetitionLite[]
  activeId?: number
}) {
  const bySport = items.reduce<Record<string, CompetitionLite[]>>(
    (g, c) => ((g[c.sport] ||= []).push(c), g),
    {},
  )
  const row = (on: boolean) =>
    `block border-l-4 px-3 py-2 text-sm ${on ? 'border-accent bg-neutral-100 font-bold' : 'border-transparent hover:bg-neutral-50'}`

  return (
    <nav
      aria-label="Competitions"
      className="max-h-80 overflow-y-auto lg:max-h-none lg:overflow-visible"
    >
      <Link href="/livescores" className={row(!activeId)}>
        All matches
      </Link>
      {Object.entries(bySport).map(([sport, list]) => (
        <section key={sport} className="mt-4">
          <h2 className="kicker mb-1 border-b border-ink pb-1">{sport}</h2>
          {list.map((c) => (
            <Link
              key={c.id}
              href={`/livescores?c=${c.id}`}
              aria-current={c.id === activeId ? 'page' : undefined}
              className={row(c.id === activeId)}
            >
              {c.name}
              {c.country && <span className="kicker block text-neutral-500">{c.country}</span>}
            </Link>
          ))}
        </section>
      ))}
    </nav>
  )
}
