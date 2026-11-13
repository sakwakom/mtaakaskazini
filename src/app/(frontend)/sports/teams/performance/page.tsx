/**
 * sports/teams/performance/page.tsx
 * Team performance, one section per competition (never mixing sports or competitions). Tabs choose
 * the sport (football, rugby, basketball...) and the scope (domestic, continental, world); filters
 * choose country and season. Only competitions ticked "Show on the analysis pages" appear. Each
 * competition shows the top 5 for goals scored, clean sheets (football only) and goals conceded, a
 * donut of each team's share of all goals, and for rugby the top 5 for tries. Rugby and basketball
 * say "points" instead of goals. Only finished matches count. See lib/teamStats.ts.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { ChartCard } from '@/components/ChartCard'
import { ChartGrid } from '@/components/ChartGrid'
import { Donut } from '@/components/Donut'
import { KpiStrip } from '@/components/KpiStrip'
import { getPayloadClient } from '@/lib/articles'
import { triesByTeam } from '@/lib/compCharts'
import { shortComp } from '@/lib/abbrev'
import { pageMeta } from '@/lib/seo'
import { ranked, rugbyDiscipline, teamTotals, top } from '@/lib/teamStats'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Team performance',
  description:
    'The top teams for goals, clean sheets and goals conceded in each competition, by sport.',
  path: '/sports/teams/performance',
})

const sel = 'w-full border border-ink p-2 text-sm'
const SCOPES: [string, string][] = [
  ['national', 'Domestic'],
  ['continental', 'Continental'],
  ['world', 'World'],
]
const rank = (s: string) =>
  /^football/i.test(s) ? 0 : /rugby/i.test(s) ? 1 : /basket/i.test(s) ? 2 : 3
const sportOf = (c: any) => (c.sport && typeof c.sport === 'object' ? c.sport : null)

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
    ...new Map(comps.filter((c) => sportOf(c)).map((c) => [sportOf(c).slug, sportOf(c)])).values(),
  ].sort((a: any, b: any) => rank(a.slug) - rank(b.slug) || a.name.localeCompare(b.name))
  const sport: any = sports.find((s: any) => s.slug === sp.sport) ?? sports[0]
  const scope = SCOPES.find(([k]) => k === sp.scope)?.[0] ?? 'national'
  const inScope = comps.filter(
    (c) => sportOf(c)?.slug === sport?.slug && (c.scope ?? 'national') === scope,
  )
  const countries = [
    ...new Set(inScope.map((c) => String(c.country ?? '').trim()).filter(Boolean)),
  ].sort()
  const country = countries.includes(sp.country ?? '') ? sp.country : undefined
  const seasons = [...new Set(inScope.map((c) => String(c.season ?? '').trim()).filter(Boolean))]
    .sort()
    .reverse()
  const season = seasons.includes(sp.season ?? '') ? sp.season : undefined
  const list = inScope
    .filter(
      (c) =>
        (!country || String(c.country ?? '').trim() === country) &&
        (!season || String(c.season ?? '').trim() === season),
    )
    .sort(
      (a, b) => (a.displayOrder ?? 9999) - (b.displayOrder ?? 9999) || a.name.localeCompare(b.name),
    )

  const active = list.find((c) => String(c.id) === sp.comp) ?? list[0]
  const shown = active ? [active] : []
  const ms = shown.length
    ? ((
        await payload.find({
          collection: 'matches',
          where: {
            and: [
              { competition: { in: shown.map((c) => c.id) } },
              { status: { equals: 'finished' } },
              { hidden: { not_equals: true } },
            ],
          },
          select: {
            home: true,
            away: true,
            homeScore: true,
            awayScore: true,
            status: true,
            competition: true,
            events: true,
            teamStats: true,
          } as any,
          limit: 20000,
          pagination: false,
          depth: 0,
        })
      ).docs as any[])
    : []
  const byComp = new Map<number, any[]>()
  for (const m of ms)
    byComp.set(Number(m.competition), [...(byComp.get(Number(m.competition)) ?? []), m])

  const word = /rugby|basket/i.test(sport?.slug ?? '') ? 'points' : 'goals'
  const q = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({ sport: sport?.slug, scope, country, season, ...p }).forEach(
      ([k, v]) => v && u.set(k, v),
    )
    return `/sports/teams/performance?${u}`
  }
  const tab = (on: boolean) =>
    `kicker whitespace-nowrap border-b-4 px-3 py-3 ${on ? 'ki-tab-on border-accent font-bold' : 'border-transparent hover:border-rule'}`

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        Team performance
      </h1>
      <nav className="mb-2 flex gap-1 overflow-x-auto" aria-label="Sport">
        {sports.map((s: any) => (
          <Link
            key={s.slug}
            href={q({ sport: s.slug, country: undefined, season: undefined })}
            className={tab(s.slug === sport?.slug)}
          >
            {s.name}
          </Link>
        ))}
      </nav>
      <nav className="mb-4 flex gap-1 overflow-x-auto" aria-label="Scope">
        {SCOPES.map(([k, label]) => (
          <Link
            key={k}
            href={q({ scope: k, country: undefined, season: undefined })}
            className={tab(k === scope)}
          >
            {label}
          </Link>
        ))}
      </nav>
      <form action="/sports/teams/performance" className="mb-6 flex flex-wrap gap-3">
        <input type="hidden" name="sport" value={sport?.slug ?? ''} />
        <input type="hidden" name="scope" value={scope} />
        <select
          name="country"
          defaultValue={country ?? ''}
          className={`${sel} sm:w-48`}
          aria-label="Country"
        >
          <option value="">All countries</option>
          {countries.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          name="season"
          defaultValue={season ?? ''}
          className={`${sel} sm:w-48`}
          aria-label="Season"
        >
          <option value="">All seasons</option>
          {seasons.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">Filter</button>
      </form>

      {!sport || list.length === 0 ? (
        <p className="kicker">
          No competition here is ticked to show on the analysis pages. Tick &quot;Show on the
          analysis pages&quot; on a competition in the admin.
        </p>
      ) : (
        <>
          <nav className="mb-5 flex flex-wrap gap-1" aria-label="Competition">{list.map((c) => (<Link key={c.id} href={q({ comp: String(c.id) })} title={c.name} className={tab(c.id === active?.id)}>{shortComp(c.name, c.shortName)}</Link>))}</nav>
          <KpiStrip
            items={[
              { label: 'Competitions', value: list.length },
              { label: 'Finished matches', value: ms.length },
              { label: 'Sport', value: sport.name },
              { label: 'Scope', value: SCOPES.find(([k]) => k === scope)![1] },
            ]}
          />
          {shown.map((c) => {
            const cm = byComp.get(c.id) ?? []
            const rows = teamTotals(cm)
            const t5 = (by: 'gf' | 'cs' | 'ga') =>
              top(rows, by).map((r) => ({
                label: r.team,
                value: r[by],
                note: `${r.played} played`,
              }))
            const lead = (by: 'gf' | 'cs' | 'ga', verb: string) => {
              const r = ranked(rows, by)[0]
              return r && r[by] > 0 ? `${r.team} ${verb}: ${r[by]}.` : undefined
            }
            const allGf = rows.reduce((n, r) => n + r.gf, 0)
            const t5gf = top(rows, 'gf')
            const share = [
              ...t5gf.map((r) => ({ label: r.team, value: r.gf })),
              { label: 'All other teams', value: allGf - t5gf.reduce((n, r) => n + r.gf, 0) },
            ]
            const tries = word === 'points' ? triesByTeam(cm).slice(0, 5) : []
            const disc = word === 'points' ? rugbyDiscipline(cm) : []
            return (
              <section key={c.id} className="mb-12 border-t-4 border-ink pt-4">
                <h2 className="headline mb-1 text-3xl">{c.name}</h2>
                <p className="kicker mb-4 text-neutral-500">
                  {[c.country, c.season, `${cm.length} finished matches`]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {rows.length === 0 ? (
                  <p className="kicker">No finished matches yet.</p>
                ) : (
                  <>
                    <ChartGrid>
                    <ChartCard
                      id={`${c.id}-gf`}
                      title={`Top 5 teams for ${word} scored`}
                      what={`The five teams that scored the most ${word} in this competition.`}
                      how={`A longer bar means more ${word}.`}
                      quick={lead('gf', 'scored the most')}
                      rows={t5('gf')}
                    />
                    <ChartCard
                      id={`${c.id}-share`}
                      title={`Share of ${word} scored`}
                      what={`How the competition's ${allGf.toLocaleString('en-US')} ${word} split between the top 5 scoring teams and everyone else.`}
                      how="Hover or tap a slice or a name: the centre shows its count and share."
                      kicker="Donut"
                    >
                      <Donut segments={share} name={`Share of ${word} scored`} unit={word} />
                    </ChartCard>
                    {word === 'goals' && (
                      <ChartCard
                        id={`${c.id}-cs`}
                        title="Top 5 teams for clean sheets"
                        what="The five teams that kept the most matches without conceding."
                        how="A longer bar means more clean sheets."
                        quick={lead('cs', 'has the most clean sheets')}
                        rows={t5('cs')}
                        empty="No clean sheets yet."
                      />
                    )}
                    <ChartCard
                      id={`${c.id}-ga`}
                      title={`Top 5 teams for ${word} conceded`}
                      what={`The five teams that let in the most ${word}.`}
                      how="A longer bar means a leakier defence. Compare it with the matches played in the note."
                      quick={lead('ga', 'conceded the most')}
                      rows={t5('ga')}
                    />
                    {disc.length > 0 && (
                      <ChartCard
                        id={`${c.id}-pens`}
                        title="Penalties conceded per match"
                        what="How many penalties each team gives away per match. Fewer means a more disciplined team."
                        how="A longer bar means more penalties conceded. The note adds handling errors and cards. Teams need 3 finished matches."
                        rows={disc.map((r) => ({
                          label: r.team,
                          value: r.pensPer,
                          note: `${r.pens} in ${r.played} matches · ${r.cards} cards${r.errPer != null ? ` · ${r.errPer} handling errors per match` : ''}`,
                        }))}
                      />
                    )}
                    {disc.some((r) => r.errPer != null) && (
                      <ChartCard
                        id={`${c.id}-errors`}
                        title="Handling errors per match"
                        what="Knock-ons and other handling errors per match, from the match stats staff entered."
                        how="A longer bar means a more error-prone team. Only matches with the figure entered count."
                        rows={disc.filter((r) => r.errPer != null).sort((x, y) => (y.errPer as number) - (x.errPer as number)).map((r) => ({
                          label: r.team,
                          value: r.errPer as number,
                          note: `${r.played} matches`,
                        }))}
                      />
                    )}
                    {tries.length > 0 && (
                      <ChartCard
                        id={`${c.id}-tries`}
                        title="Top 5 teams for tries"
                        what="The five teams that scored the most tries, from the try events entered on matches."
                        how="A longer bar means more tries."
                        rows={tries.map((t) => ({ label: t.team, value: t.n }))}
                      />
                    )}
                    </ChartGrid>
                  </>
                )}
              </section>
            )
          })}
        </>
      )}
    </div>
  )
}
