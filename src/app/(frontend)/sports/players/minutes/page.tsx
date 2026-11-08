/**
 * sports/players/minutes/page.tsx
 * Playing minutes and substitutions, one competition at a time (sport and competition tabs). PLAYING
 * MINUTES: top 10 outfield players. SUBSTITUTIONS: most subbed on, most subbed off and top impact subs
 * (came on and then scored). LINE-UP CHANGES: teams that change their starting side most from match to
 * match. Minutes come from line-ups plus substitution events; a match with no line-up is skipped. See
 * lib/minutes.ts.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { ChartCard } from '@/components/ChartCard'
import { KpiStrip } from '@/components/KpiStrip'
import { SubTabs } from '@/components/SubTabs'
import { shortComp } from '@/lib/abbrev'
import { getPayloadClient } from '@/lib/articles'
import { playerMinutes, tinkering } from '@/lib/minutes'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Playing minutes and substitutions',
  description:
    'Who plays the most minutes, who is subbed on and off most, the best impact substitutes and which teams change their line-up most.',
  path: '/sports/players/minutes',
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
  const view = ['subs', 'tinkering'].includes(sp.view ?? '') ? (sp.view as string) : 'minutes'
  const q = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({
      sport: sport?.slug,
      comp: active ? String(active.id) : undefined,
      view,
      ...p,
    }).forEach(([k, v]) => v && u.set(k, v))
    return `/sports/players/minutes?${u}`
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
  const { players, used, drafts } = playerMinutes(matches, lineups)
  const ids = [...players.keys()]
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
    ...players.get(String(d.id))!,
    name: String(d.name),
    team: d.team && typeof d.team === 'object' ? String(d.team.displayName || d.team.name) : '-',
    pos: String(d.position ?? ''),
  }))
  const outfield = rows.filter((r) => r.pos !== 'GK')
  const label = (r: (typeof rows)[number]) => `${r.name} (${r.team})`
  const mins = [...outfield]
    .filter((r) => r.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes)
    .slice(0, 10)
  const ons = [...rows]
    .filter((r) => r.on > 0)
    .sort((a, b) => b.on - a.on || a.name.localeCompare(b.name))
  const offs = [...rows]
    .filter((r) => r.off > 0)
    .sort((a, b) => b.off - a.off || a.name.localeCompare(b.name))
  const imp = [...rows].filter((r) => r.goals > 0).sort((a, b) => b.goals - a.goals || b.on - a.on)
  const tink = tinkering(matches, lineups)

  return (
    <div className="py-8">
      <p className="kicker">The Analyst</p>
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        Playing minutes and substitutions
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
          ['minutes', 'Playing minutes', q({ view: 'minutes' })],
          ['subs', 'Substitutions', q({ view: 'subs' })],
          ['tinkering', 'Line-up changes', q({ view: 'tinkering' })],
        ]}
        current={view}
        label="Minutes views"
      />
      <p className="mb-4 max-w-2xl text-sm text-neutral-600">
        Worked out from each match&apos;s line-up and its substitution events. Matches with no
        line-up are skipped, so the figures grow as line-ups and substitutions are entered.
      </p>
      {!active ? (
        <p className="kicker">No competition is ticked to show on the analysis pages.</p>
      ) : used === 0 ? (
        <p className="kicker">
          No finished match in {active.name} has a line-up yet. Add line-ups, then substitutions on
          the match Events tab.
        </p>
      ) : (
        <>
          <KpiStrip
            items={[
              { label: 'Line-ups used', value: used },
              {
                label: 'Still drafts',
                value: drafts,
                hint: drafts ? 'Draft line-ups may show the wrong players' : undefined,
              },
              { label: 'Players with minutes', value: rows.filter((r) => r.minutes > 0).length },
              { label: 'Substitutions', value: Math.round(rows.reduce((n, r) => n + r.on, 0)) },
            ]}
          />
          {view === 'minutes' && (
            <ChartCard
              id="minutes"
              title="Top 10 outfield players by minutes played"
              what={`Minutes on the pitch in ${active.name}: starters from kick-off, substitutes from the minute they came on, until a substitution or a red card. Goalkeepers are left out.`}
              how="A longer bar means more minutes. The note gives appearances, starts and minutes per appearance."
              quick={
                mins[0]
                  ? `${label(mins[0])} has played the most: ${mins[0].minutes} minutes.`
                  : undefined
              }
              rows={mins.map((r) => ({
                label: label(r),
                value: r.minutes,
                note: `${r.apps} appearances · ${r.starts} starts · ${Math.round(r.minutes / r.apps)} min each`,
              }))}
              empty="No minutes yet."
            />
          )}
          {view === 'subs' && (
            <>
              <ChartCard
                id="on"
                title="Most subbed on"
                what="Players who came off the bench the most."
                how="A longer bar means more substitute appearances."
                rows={ons.map((r) => ({ label: label(r), value: r.on }))}
                max={10}
                empty="No substitutions entered yet. Add Substitution events on the match."
              />
              <ChartCard
                id="off"
                title="Most subbed off"
                what="Players taken off the most."
                how="A longer bar means they leave the pitch early more often."
                rows={offs.map((r) => ({ label: label(r), value: r.off }))}
                max={10}
                empty="No substitutions entered yet."
              />
              <ChartCard
                id="impact"
                title="Top impact substitutes"
                what="Players who came on and then scored in the same match, ranked by goals after coming on."
                how="A longer bar means more goals as a substitute. The note gives how many of their appearances off the bench brought a goal."
                rows={imp.map((r) => ({
                  label: label(r),
                  value: r.goals,
                  note: `${r.impact} matches with a goal · subbed on ${r.on} times`,
                }))}
                max={10}
                empty="No substitute has scored after coming on yet."
              />
            </>
          )}
          {view === 'tinkering' && (
            <ChartCard
              id="tink"
              title="Teams that change their starting side most"
              what="For each team, the average number of players in the starting side who were not in the previous match's starting side. Teams need at least 2 line-ups."
              how="A longer bar means more changes from match to match. The note gives the total changes and how many times the side stayed the same."
              quick={
                tink[0]
                  ? `${tink[0].team} changes the most: ${tink[0].avg} players per match.`
                  : undefined
              }
              rows={tink.map((t) => ({
                label: t.team,
                value: t.avg,
                note: `${t.total} changes over ${t.lineups} line-ups · same side ${t.unchanged} times`,
              }))}
              empty="No team has 2 line-ups yet."
            />
          )}
        </>
      )}
    </div>
  )
}
