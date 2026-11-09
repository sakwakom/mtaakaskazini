/**
 * sports/players/positions/page.tsx
 * Players by position, one competition at a time (sport and competition tabs). Three views: SCORERS
 * (goals and scored penalties; tries for rugby), YELLOW CARDS and RED CARDS (red and second yellow).
 * Each view shows an interactive donut of the share by position group, then the top 5 in each group:
 * Goalkeepers, Defenders (RB, CB, LB), Midfielders (MID, LW, RW), Forwards (S) and Position not set.
 * Counts come only from events where a squad player was picked; events with a typed name only are
 * left out and counted in a note.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { ChartCard } from '@/components/ChartCard'
import { Donut } from '@/components/Donut'
import { KpiStrip } from '@/components/KpiStrip'
import { SubTabs } from '@/components/SubTabs'
import { shortComp } from '@/lib/abbrev'
import { getPayloadClient } from '@/lib/articles'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Players by position',
  description:
    'Top scorers, yellow cards and red cards for goalkeepers, defenders, midfielders and forwards.',
  path: '/sports/players/positions',
})

const rank = (s: string) =>
  /^football/i.test(s) ? 0 : /rugby/i.test(s) ? 1 : /basket/i.test(s) ? 2 : 3
const sportOf = (c: any) => (c.sport && typeof c.sport === 'object' ? c.sport : null)
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const tab = (on: boolean) =>
  `kicker whitespace-nowrap border-b-4 px-3 py-3 ${on ? 'ki-tab-on border-accent font-bold' : 'border-transparent hover:border-rule'}`
const GROUPS: [string, string, string[]][] = [
  ['gk', 'Goalkeepers', ['GK']],
  ['def', 'Defenders', ['RB', 'CB', 'LB']],
  ['mid', 'Midfielders', ['MID', 'LW', 'RW']],
  ['fwd', 'Forwards', ['S']],
]
const groupOf = (pos: string) => GROUPS.find((g) => g[2].includes(pos))?.[1] ?? 'Position not set'
const ORDER = [...GROUPS.map((g) => g[1]), 'Position not set']

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const comps = (
    await payload.find({
      collection: 'competitions',
      where: { and: [{ active: { not_equals: false } }, { showInCharts: { not_equals: false } }] },
      sort: 'name',
      limit: 500,
      depth: 1,
      pagination: false,
    })
  ).docs as any[]
  const sports = [
    ...new Map(comps.filter(sportOf).map((c) => [sportOf(c).slug, sportOf(c)])).values(),
  ].sort((a: any, b: any) => rank(a.slug) - rank(b.slug) || a.name.localeCompare(b.name))
  const sport: any = sports.find((s: any) => s.slug === sp.sport) ?? sports[0]
  const list = comps
    .filter((c) => sportOf(c)?.slug === sport?.slug)
    .sort(
      (a, b) => (a.displayOrder ?? 9999) - (b.displayOrder ?? 9999) || a.name.localeCompare(b.name),
    )
  const active = list.find((c) => String(c.id) === sp.comp) ?? list[0]
  const view = sp.view === 'yellow' || sp.view === 'red' ? sp.view : 'goals'
  const rugby = /rugby/i.test(sport?.slug ?? '')
  const q = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({
      sport: sport?.slug,
      comp: active ? String(active.id) : undefined,
      view,
      ...p,
    }).forEach(([k, v]) => v && u.set(k, v))
    return `/sports/players/positions?${u}`
  }

  const matches = active
    ? ((
        await payload.find({
          collection: 'matches',
          where: {
            and: [
              { competition: { equals: active.id } },
              { status: { equals: 'finished' } },
              { hidden: { not_equals: true } },
            ],
          },
          select: { events: true } as any,
          limit: 5000,
          pagination: false,
          depth: 0,
        })
      ).docs as any[])
    : []
  const want = (t: string) =>
    view === 'goals'
      ? rugby
        ? t === 'try'
        : t === 'goal' || t === 'penalty'
      : view === 'yellow'
        ? t === 'yellow'
        : t === 'red' || t === 'second-yellow'
  const count = new Map<string, number>()
  let untied = 0
  for (const m of matches)
    for (const e of m.events ?? []) {
      if (!want(e.type)) continue
      const ref = idOf(e.playerRef)
      if (!ref) {
        untied++
        continue
      }
      count.set(String(ref), (count.get(String(ref)) ?? 0) + 1)
    }
  const ids = [...count.keys()]
  const docs = ids.length
    ? ((
        await payload.find({
          collection: 'squad-players',
          where: { id: { in: ids } },
          limit: ids.length,
          pagination: false,
          depth: 1,
        })
      ).docs as any[])
    : []
  const rows = docs.map((d) => ({
    name: String(d.name),
    team: d.team && typeof d.team === 'object' ? String(d.team.displayName || d.team.name) : '-',
    pos: String(d.position ?? ''),
    group: groupOf(String(d.position ?? '')),
    n: count.get(String(d.id)) ?? 0,
  }))
  const by = (g: string) =>
    rows.filter((r) => r.group === g).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
  const total = rows.reduce((a, r) => a + r.n, 0)
  const noun =
    view === 'goals'
      ? rugby
        ? 'tries'
        : 'goals'
      : view === 'yellow'
        ? 'yellow cards'
        : 'red cards'
  const title =
    view === 'goals'
      ? rugby
        ? 'Try scorers'
        : 'Top scorers'
      : view === 'yellow'
        ? 'Most yellow cards'
        : 'Most red cards'

  return (
    <div className="py-8">
      <p className="kicker">The Analyst</p>
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        Players by position
      </h1>
      <nav className="mb-2 flex gap-1 overflow-x-auto" aria-label="Sport">
        {sports.map((s: any) => (
          <Link
            key={s.slug}
            href={q({ sport: s.slug, comp: undefined })}
            className={tab(s.slug === sport?.slug)}
          >
            {s.name}
          </Link>
        ))}
      </nav>
      <nav className="mb-3 flex flex-wrap gap-1" aria-label="Competition">
        {list.map((c) => (
          <Link
            key={c.id}
            href={q({ comp: String(c.id) })}
            title={c.name}
            className={tab(c.id === active?.id)}
          >
            {shortComp(c.name, c.shortName)}
          </Link>
        ))}
      </nav>
      <SubTabs
        tabs={[
          ['goals', rugby ? 'Try scorers' : 'Scorers', q({ view: 'goals' })],
          ['yellow', 'Yellow cards', q({ view: 'yellow' })],
          ['red', 'Red cards', q({ view: 'red' })],
        ]}
        current={view}
        label="Position views"
      />
      {!active ? (
        <p className="kicker">No competition is ticked to show on the analysis pages.</p>
      ) : total === 0 ? (
        <p className="kicker">
          No {noun} are linked to a squad player in {active.name} yet. Pick the player from the
          squad on the match events.
        </p>
      ) : (
        <>
          <KpiStrip
            items={[
              { label: `Total ${noun}`, value: total },
              { label: 'Players', value: rows.length },
              {
                label: 'Top group',
                value: ORDER.map(
                  (g) => [g, by(g).reduce((a, r) => a + r.n, 0)] as [string, number],
                ).sort((a, b) => b[1] - a[1])[0][0],
              },
              {
                label: 'Not linked to a player',
                value: untied,
                hint: untied ? 'Events with a typed name only' : undefined,
              },
            ]}
          />
          <ChartCard
            id="share"
            title={`Share of ${noun} by position`}
            what={`How the ${total} ${noun} in ${active.name} split between goalkeepers, defenders, midfielders and forwards.`}
            how="Hover or tap a slice or a name: the centre shows the count and share. Players with no position set are shown apart."
            kicker="Donut"
          >
            <Donut
              name={`${title} by position`}
              unit={noun}
              segments={ORDER.map((g) => ({ label: g, value: by(g).reduce((a, r) => a + r.n, 0) }))}
            />
          </ChartCard>
          {ORDER.map((g) => {
            const r = by(g)
            return r.length === 0 ? null : (
              <ChartCard
                key={g}
                id={g}
                title={`${title}: ${g}`}
                what={`The five ${g.toLowerCase()} with the most ${noun} in ${active.name}.`}
                how="A longer bar means more. The note gives the exact position."
                quick={`${r[0].name} (${r[0].team}) leads with ${r[0].n}.`}
                rows={r
                  .slice(0, 5)
                  .map((x) => ({
                    label: `${x.name} (${x.team})`,
                    value: x.n,
                    note: x.pos || 'Position not set',
                  }))}
                max={5}
              />
            )
          })}
        </>
      )}
    </div>
  )
}
