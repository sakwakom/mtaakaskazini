/**
 * CompetitionSidebar.tsx
 * Pacer Dark Theme.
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
    `block border-l-2 px-3 py-2 font-mono text-[12px] uppercase tracking-widest transition-colors ${
      on
        ? 'border-[#83c68e] text-[#83c68e] bg-white/5'
        : 'border-transparent text-white/50 hover:bg-white/5 hover:text-white'
    }`

  return (
    <nav
      aria-label="Competitions"
      className="max-h-80 overflow-y-auto lg:max-h-none lg:overflow-visible"
    >
      <Link href="/livescores" prefetch={false} className={row(!activeId)}>
        All matches
      </Link>
      {Object.entries(bySport).map(([sport, list]) => (
        <section key={sport} className="mt-6">
          <h2 className="font-mono text-[10px] uppercase tracking-widest text-white/30 mb-2 border-b border-dotted border-white/15 pb-2">
            {sport}
          </h2>
          <div className="space-y-0.5 mt-2">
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
                    className={`block font-mono text-[9px] mt-0.5 ${c.id === activeId ? 'text-[#83c68e]/70' : 'text-white/30'}`}
                  >
                    {c.country}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </nav>
  )
}
