/**
 * sports/players/lineups/page.tsx
 * Line-up trends for one club in one competition (sport, competition and club pickers). CONSISTENCY: a
 * grid of every player against every match (start, bench, not in the sheet), start share bars and the
 * longest and current runs of starts. CHANGES: new players in the starting side at each match as a line
 * chart, and a table of who came in and who went out. DROPPED AND PROMOTED: the last 3 line-ups against
 * the earlier ones (needs 6). Matches with no line-up are skipped. See lib/lineupTrends.ts.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { ChartCard } from '@/components/ChartCard'
import { KpiStrip } from '@/components/KpiStrip'
import { RoleGrid } from '@/components/RoleGrid'
import { SubTabs } from '@/components/SubTabs'
import { shortComp } from '@/lib/abbrev'
import { getPayloadClient } from '@/lib/articles'
import { WINDOW, changes, movers, sheetsOf, summary, teamCounts } from '@/lib/lineupTrends'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Line-up trends',
  description:
    'Who starts, who was dropped, who was promoted into the side and how consistent each club\u2019s line-up is through the season.',
  path: '/sports/players/lineups',
})

const rank = (s: string) =>
  /^football/i.test(s) ? 0 : /rugby/i.test(s) ? 1 : /basket/i.test(s) ? 2 : 3
const sportOf = (c: any) => (c.sport && typeof c.sport === 'object' ? c.sport : null)
const tab = (on: boolean) =>
  `kicker whitespace-nowrap border-b-4 px-3 py-3 ${on ? 'ki-tab-on border-accent font-bold' : 'border-transparent hover:border-rule'}`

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
  const view = sp.view === 'changes' || sp.view === 'movers' ? sp.view : 'consistency'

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
          limit: 3000,
          pagination: false,
          depth: 0,
        })
      ).docs as any[])
    : []
  const lineups = matches.length
    ? ((
        await payload.find({
          collection: 'lineups',
          where: { match: { in: matches.map((m) => m.id) } },
          limit: 6000,
          pagination: false,
          depth: 0,
        })
      ).docs as any[])
    : []
  const teams = teamCounts(matches, lineups)
  const team = teams.find((t) => t.key === sp.team) ?? teams[0]
  const sheets = team ? sheetsOf(matches, lineups, team.key) : []
  const runs = summary(sheets)
  const ids = runs.map((r) => r.id)
  const docs = ids.length
    ? ((
        await payload.find({
          collection: 'squad-players',
          where: { id: { in: ids } },
          limit: ids.length,
          pagination: false,
          depth: 0,
        })
      ).docs as any[])
    : []
  const name = (id: string) => String(docs.find((d) => String(d.id) === id)?.name ?? `Player ${id}`)
  const q = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({
      sport: sport?.slug,
      comp: active ? String(active.id) : undefined,
      team: team?.key,
      view,
      ...p,
    }).forEach(([k, v]) => v && u.set(k, v))
    return `/sports/players/lineups?${u}`
  }
  const cols = sheets.map((s, i) => ({ n: i + 1, text: `${s.date} v ${s.opp}` }))
  const ch = changes(sheets)
  const mv = movers(runs, sheets.length)
  const drafts = sheets.filter((s) => !s.complete).length
  const ever = runs.filter((r) => r.starts === sheets.length).length

  return (
    <div className="py-8">
      <p className="kicker">The Analyst</p>
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        Line-up trends
      </h1>
      <nav className="mb-2 flex gap-1 overflow-x-auto" aria-label="Sport">
        {sports.map((s: any) => (
          <Link
            key={s.slug}
            href={q({ sport: s.slug, comp: undefined, team: undefined })}
            className={tab(s.slug === sport?.slug)}
          >
            {s.name}
          </Link>
        ))}
      </nav>
      <nav className="mb-2 flex flex-wrap gap-1" aria-label="Competition">
        {list.map((c) => (
          <Link
            key={c.id}
            href={q({ comp: String(c.id), team: undefined })}
            title={c.name}
            className={tab(c.id === active?.id)}
          >
            {shortComp(c.name, c.shortName)}
          </Link>
        ))}
      </nav>
      <form action="/sports/players/lineups" className="mb-3 flex flex-wrap gap-2">
        <input type="hidden" name="sport" value={sport?.slug ?? ''} />
        <input type="hidden" name="comp" value={active?.id ?? ''} />
        <input type="hidden" name="view" value={view} />
        <select
          name="team"
          defaultValue={team?.key ?? ''}
          className="border border-ink p-2 text-sm"
          aria-label="Club"
        >
          {teams.map((t) => (
            <option key={t.key} value={t.key}>
              {t.team} ({t.n} line-ups)
            </option>
          ))}
        </select>
        <button className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">Show</button>
      </form>
      <SubTabs
        tabs={[
          ['consistency', 'Consistency', q({ view: 'consistency' })],
          ['changes', 'Changes', q({ view: 'changes' })],
          ['movers', 'Dropped and promoted', q({ view: 'movers' })],
        ]}
        current={view}
        label="Line-up views"
      />
      {!active || !team ? (
        <p className="kicker">
          No club has 2 finished matches with line-ups in this competition yet.
        </p>
      ) : (
        <>
          <KpiStrip
            items={[
              { label: 'Line-ups used', value: sheets.length },
              { label: 'Players used', value: runs.length },
              { label: 'Ever-present starters', value: ever },
              {
                label: 'Still drafts',
                value: drafts,
                hint: drafts ? 'A draft may show the wrong players' : undefined,
              },
            ]}
          />
          {view === 'consistency' && (
            <>
              <ChartCard
                id="grid"
                title={`${team.team}: who played in each match`}
                what="Every player against every match, oldest first. Dark green is a start, light green the bench, empty not in the sheet."
                how="Read across a row to see a player's season. A solid dark run is a regular, a gap shows a drop from the side. Hover a cell for the date and opponent."
                kicker="Grid"
              >
                <RoleGrid
                  cols={cols}
                  rows={runs
                    .slice(0, 40)
                    .map((r) => ({
                      label: name(r.id),
                      roles: r.roles,
                      note: `${r.starts}/${sheets.length}`,
                    }))}
                />
              </ChartCard>
              <ChartCard
                id="share"
                title="How consistent each player's place is"
                what="The share of this club's line-ups each player started."
                how="A longer bar means a steadier place in the side. The note gives the current and longest run of starts."
                quick={
                  runs[0]
                    ? `${name(runs[0].id)} started ${runs[0].starts} of ${sheets.length}.`
                    : undefined
                }
                rows={runs
                  .slice(0, 25)
                  .map((r) => ({
                    label: name(r.id),
                    value: r.share,
                    note: `${r.starts} starts · ${r.bench} on the bench · run now ${r.current}, longest ${r.longest}`,
                  }))}
                unit="%"
                max={15}
              />
            </>
          )}
          {view === 'changes' && (
            <>
              <ChartCard
                id="changes"
                title="New players in the starting side, match by match"
                what="How many players in each starting side were not in the previous match's starting side."
                how="A high point means a lot of changes after the previous match. A flat line near 0 is a settled side. Hover a point for the match."
                quick={
                  ch.length
                    ? `${ch.reduce((a, c) => a + c.inn.length, 0)} changes over ${ch.length} matches.`
                    : undefined
                }
                asLine
                rows={ch.map((c) => ({
                  label: `#${c.number}`,
                  value: c.inn.length,
                  note: `${c.sheet.date} v ${c.sheet.opp}`,
                }))}
                empty="Needs 2 line-ups."
              />
              <ChartCard
                id="who"
                title="Who came in and who went out"
                what="For the latest matches, the players added to the starting side and the players who left it."
                how="Newest first. Names under In are new to the side; names under Out were in the previous match's side."
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-ink text-left">
                        <th className="py-2 pr-3">Match</th>
                        <th className="py-2 pr-3">In</th>
                        <th className="py-2 pr-3">Out</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...ch]
                        .reverse()
                        .slice(0, 12)
                        .map((c) => (
                          <tr key={c.number} className="border-b border-rule align-top">
                            <td className="whitespace-nowrap py-2 pr-3 font-bold">
                              #{c.number} {c.sheet.date} v {c.sheet.opp}
                            </td>
                            <td className="py-2 pr-3">{c.inn.map(name).join(', ') || '-'}</td>
                            <td className="py-2 pr-3">{c.out.map(name).join(', ') || '-'}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </ChartCard>
            </>
          )}
          {view === 'movers' &&
            (sheets.length < WINDOW * 2 ? (
              <p className="kicker">
                Dropped and promoted needs at least {WINDOW * 2} line-ups. {team.team} has{' '}
                {sheets.length}.
              </p>
            ) : (
              <>
                <ChartCard
                  id="dropped"
                  title="Dropped from the side"
                  what={`Players who started at least half of the earlier line-ups but none of the last ${WINDOW}.`}
                  how="The bar is how many of the earlier line-ups they started. A player may be injured or rested: line-ups do not say why."
                  rows={mv.dropped.map((r) => ({
                    label: name(r.id),
                    value: r.starts,
                    note: `${r.bench} times on the bench`,
                  }))}
                  empty="No player has been dropped on this rule."
                />
                <ChartCard
                  id="promoted"
                  title="Promoted into the side"
                  what={`Players who started under a quarter of the earlier line-ups but 2 or more of the last ${WINDOW}.`}
                  how="The bar is their starts in the last 3 line-ups."
                  rows={mv.promoted.map((r) => ({
                    label: name(r.id),
                    value: r.roles.slice(-WINDOW).filter((x) => x === 'S').length,
                    note: `${r.starts} starts in all`,
                  }))}
                  empty="No player has moved into the side on this rule."
                />
              </>
            ))}
        </>
      )}
    </div>
  )
}
