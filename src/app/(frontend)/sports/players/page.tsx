/**
 * sports/players/page.tsx
 * Players, one competition at a time. Tabs choose the sport and the level (leagues and cups for
 * clubs, or international for national teams); a tab per competition keeps leagues apart (country and
 * season filters, so a Tanzanian league never mixes with a Kenyan one). Three views per competition:
 * PLAYERS (table: team, number, position, goals or tries, cards), TOP SCORERS, and CHARTS (top
 * scorers, share of goals by team as a donut, position mix donut, cards by team, and a scatter of
 * scoring against cards). Figures come only from that competition's finished matches, credited
 * through the player linked on each event. International adds CAREER FOR COUNTRY: all of a person's
 * national-team matches in the sport, with squad records linked by "Same person as" combined (a
 * rugby player in the 15s and the 7s sides) and the formats listed. Rugby counts tries.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import type { Where } from 'payload'
import { ChartCard } from '@/components/ChartCard'
import { Donut } from '@/components/Donut'
import { KpiStrip } from '@/components/KpiStrip'
import { PageCharts } from '@/components/PageCharts'
import { Scatter } from '@/components/Scatter'
import { shortComp } from '@/lib/abbrev'
import { getPayloadClient } from '@/lib/articles'
import { formatByValue } from '@/lib/lineupFormats'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Players',
  description:
    'Players by league and competition: goals, tries and cards, with national team players shown separately.',
  path: '/sports/players',
})

const PAGE = 50
const sel = 'w-full border border-ink p-2 text-sm'
const th = 'py-2 pr-3 text-right'
const POS = ['GK', 'RB', 'CB', 'LB', 'MID', 'LW', 'RW', 'S']
const POS_NAME: Record<string, string> = {
  GK: 'Goalkeeper',
  RB: 'Right Back',
  CB: 'Center Back',
  LB: 'Left Back',
  MID: 'Midfielder',
  LW: 'Left Winger',
  RW: 'Right Winger',
  S: 'Striker',
}
const GROUP: Record<string, string> = {
  GK: 'Goalkeepers',
  RB: 'Defenders',
  CB: 'Defenders',
  LB: 'Defenders',
  MID: 'Midfielders',
  LW: 'Midfielders',
  RW: 'Midfielders',
  S: 'Forwards',
}
const rank = (s: string) =>
  /^football/i.test(s) ? 0 : /rugby/i.test(s) ? 1 : /basket/i.test(s) ? 2 : 3
const sportOf = (c: any) => (c.sport && typeof c.sport === 'object' ? c.sport : null)
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const tab = (on: boolean) =>
  `kicker whitespace-nowrap border-b-4 px-3 py-3 ${on ? 'ki-tab-on border-accent font-bold' : 'border-transparent hover:border-rule'}`

type S = { goals: number; tries: number; og: number; yellow: number; red: number; conv: number; pk: number; dg: number; assists: number }
const blank = (): S => ({ goals: 0, tries: 0, og: 0, yellow: 0, red: 0, conv: 0, pk: 0, dg: 0, assists: 0 })

function tally(matches: any[], rugby = false): Map<string, S> {
  const map = new Map<string, S>()
  for (const m of matches)
    for (const e of m.events ?? []) {
      const aref = idOf(e.assistRef)
      if (aref) {
        const as = map.get(String(aref)) ?? blank()
        as.assists++
        map.set(String(aref), as)
      }
      const ref = idOf(e.playerRef)
      if (!ref) continue
      const s = map.get(String(ref)) ?? blank()
      if (e.type === 'goal' || (e.type === 'penalty' && !rugby)) s.goals++
      else if (e.type === 'try') s.tries++
      else if (rugby && e.type === 'conversion') s.conv++
      else if (rugby && e.type === 'penalty') s.pk++
      else if (rugby && e.type === 'drop-goal') s.dg++
      else if (e.type === 'own-goal') s.og++
      else if (e.type === 'assist') s.assists++
      else if (e.type === 'yellow') s.yellow++
      else if (e.type === 'red' || e.type === 'second-yellow') s.red++
      map.set(String(ref), s)
    }
  return map
}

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
  const level = sp.level === 'national' ? 'national' : 'clubs'
  const inLevel = comps.filter(
    (c) =>
      sportOf(c)?.slug === sport?.slug &&
      ((c.participants ?? 'clubs') === 'national-teams') === (level === 'national'),
  )
  const countries = [
    ...new Set(inLevel.map((c) => String(c.country ?? '').trim()).filter(Boolean)),
  ].sort()
  const country = countries.includes(sp.country ?? '') ? sp.country : undefined
  const seasons = [...new Set(inLevel.map((c) => String(c.season ?? '').trim()).filter(Boolean))]
    .sort()
    .reverse()
  const season = seasons.includes(sp.season ?? '') ? sp.season : undefined
  const list = inLevel
    .filter(
      (c) =>
        (!country || String(c.country ?? '').trim() === country) &&
        (!season || String(c.season ?? '').trim() === season),
    )
    .sort(
      (a, b) => (a.displayOrder ?? 9999) - (b.displayOrder ?? 9999) || a.name.localeCompare(b.name),
    )
  const active = list.find((c) => String(c.id) === sp.comp) ?? list[0]
  const rugby = /rugby/i.test(sport?.slug ?? '')
  const label = rugby ? 'Tries' : 'Goals'
  const views: [string, string][] = [
    ['players', 'Players'],
    ['top', rugby ? 'Top try scorers' : 'Top scorers'],
    ['charts', 'Charts'],
    ...(level === 'national' ? ([['career', 'Career for country']] as [string, string][]) : []),
  ]
  const view = views.some(([v]) => v === sp.view) ? (sp.view as string) : 'players'
  const scopeIds = view === 'career' ? inLevel.map((c) => c.id) : active ? [active.id] : []

  const matches = scopeIds.length
    ? ((
        await payload.find({
          collection: 'matches',
          where: {
            and: [
              { competition: { in: scopeIds } },
              { status: { equals: 'finished' } },
              { hidden: { not_equals: true } },
            ],
          },
          select: { events: true, homeTeam: true, awayTeam: true } as any,
          limit: 20000,
          pagination: false,
          depth: 0,
        })
      ).docs as any[])
    : []
  const teamIds = [
    ...new Set(matches.flatMap((m) => [idOf(m.homeTeam), idOf(m.awayTeam)]).filter(Boolean)),
  ]
  const stats = tally(matches, rugby)

  const gender = sp.gender === 'male' || sp.gender === 'female' ? sp.gender : undefined
  const q = (sp.q ?? '').trim().slice(0, 60)
  const pos = POS.includes(sp.pos ?? '') ? sp.pos : undefined
  const teamPick = teamIds.map(String).includes(sp.team ?? '') ? sp.team : undefined
  const and: Where[] = [{ team: { in: teamIds.length ? teamIds : [-1] } }]
  if (gender) and.push({ gender: { equals: gender } })
  if (pos) and.push({ position: { equals: pos } })
  if (teamPick) and.push({ team: { equals: teamPick } })
  if (q) and.push({ name: { like: q } })
  const players = teamIds.length
    ? (
        (
          await payload.find({
            collection: 'squad-players',
            where: {
              and: [
                ...and,
                { isMinor: { not_equals: true } },
              ],
            } as Where,
            sort: 'name',
            limit: 3000,
            pagination: false,
            depth: 1,
            overrideAccess: false,
          })
        ).docs as any[]
      ).filter((p) => {
        const dob = p?.dateOfBirth ? new Date(String(p.dateOfBirth)) : null
        const cutoff = new Date()
        cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 18)
        if (dob && !Number.isNaN(dob.getTime()) && dob > cutoff) return false
        if (p?.team && typeof p.team === 'object' && p.team.isYouth) return false
        return true
      })
    : []
  const teamList = teamIds.length
    ? ((
        await payload.find({
          collection: 'teams',
          where: { id: { in: teamIds } },
          sort: 'name',
          limit: 500,
          depth: 0,
          pagination: false,
        })
      ).docs as any[])
    : []

  const of = (id: number): S => stats.get(String(id)) ?? blank()
  const score = (s: S) => (rugby ? s.tries : s.goals)
  const cards = (s: S) => s.yellow + s.red
  const tname = (p: any) =>
    p.team && typeof p.team === 'object' ? String(p.team.displayName || p.team.name) : '-'
  const sort = sp.sort === 'score' || sp.sort === 'cards' ? sp.sort : 'name'
  const sorted = [...players].sort(
    (a, b) =>
      (sort === 'score'
        ? score(of(b.id)) - score(of(a.id))
        : sort === 'cards'
          ? cards(of(b.id)) - cards(of(a.id))
          : 0) || String(a.name).localeCompare(b.name),
  )
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE))
  const page = Math.min(Math.max(Number(sp.page) || 1, 1), pages)
  const shown = sorted.slice((page - 1) * PAGE, page * PAGE)

  const u = (p: Record<string, string | undefined>) => {
    const x = new URLSearchParams()
    Object.entries({
      sport: sport?.slug,
      level,
      country,
      season,
      comp: active ? String(active.id) : undefined,
      view,
      gender,
      team: teamPick,
      pos,
      q: q || undefined,
      sort: sort === 'name' ? undefined : sort,
      ...p,
    }).forEach(([k, v]) => v && x.set(k, v))
    return `/sports/players?${x}`
  }
  const keep = { sport: sport?.slug, level, country, season, comp: active?.id, view }

  // charts
  const withScore = sorted
    .map((p) => ({ p, s: of(p.id) }))
    .filter((x) => score(x.s) > 0)
    .sort((a, b) => score(b.s) - score(a.s) || String(a.p.name).localeCompare(b.p.name))
  const byTeam = new Map<string, { n: number; cards: number }>()
  for (const { p, s } of sorted.map((p) => ({ p, s: of(p.id) }))) {
    const t = tname(p)
    const r = byTeam.get(t) ?? { n: 0, cards: 0 }
    r.n += score(s)
    r.cards += cards(s)
    byTeam.set(t, r)
  }
  const shareRows = [...byTeam.entries()]
    .map(([label, v]) => ({ label, value: v.n }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value)
  const mix = new Map<string, number>()
  for (const p of sorted)
    mix.set(
      GROUP[p.position] ?? 'Position not set',
      (mix.get(GROUP[p.position] ?? 'Position not set') ?? 0) + 1,
    )
  const cardRows = [...byTeam.entries()]
    .map(([label, v]) => ({ label, value: v.cards }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value)
  const dots = sorted
    .map((p) => ({ label: String(p.name), x: score(of(p.id)), y: cards(of(p.id)), note: tname(p) }))
    .filter((d) => d.x > 0 || d.y > 0)
    .slice(0, 80)

  // career for country (squad records linked as the same person are combined)
  const career = new Map<string, { name: string; teams: Set<string>; formats: Set<string>; s: S }>()
  if (view === 'career')
    for (const p of players) {
      const key = String(idOf(p.samePerson) ?? p.id)
      const c = career.get(key) ?? {
        name: String(p.name),
        teams: new Set<string>(),
        formats: new Set<string>(),
        s: blank(),
      }
      const s = of(p.id)
      c.s.goals += s.goals
      c.s.tries += s.tries
      c.s.og += s.og
      c.s.yellow += s.yellow
      c.s.assists += s.assists
      c.s.red += s.red
      c.s.conv += s.conv
      c.s.pk += s.pk
      c.s.dg += s.dg
      c.teams.add(tname(p))
      const f = p.team && typeof p.team === 'object' ? formatByValue(p.team.format)?.label : ''
      if (f) c.formats.add(f)
      career.set(key, c)
    }
  const careerRows = [...career.values()].sort(
    (a, b) => score(b.s) - score(a.s) || cards(b.s) - cards(a.s) || a.name.localeCompare(b.name),
  )

  const filtered = Boolean(gender || teamPick || pos || q)
  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">Players</h1>
      <PageCharts page="players" slot="top" className="mb-6" />
      <nav className="mb-2 flex gap-1 overflow-x-auto" aria-label="Sport">
        {sports.map((s: any) => (
          <Link
            key={s.slug}
            href={u({
              sport: s.slug,
              comp: undefined,
              country: undefined,
              season: undefined,
              team: undefined,
              pos: undefined,
              page: undefined,
            })}
            className={tab(s.slug === sport?.slug)}
          >
            {s.name}
          </Link>
        ))}
      </nav>
      <nav className="mb-2 flex gap-1" aria-label="Level">
        <Link
          href={u({
            level: 'clubs',
            comp: undefined,
            country: undefined,
            team: undefined,
            page: undefined,
          })}
          className={tab(level === 'clubs')}
        >
          Leagues and cups
        </Link>
        <Link
          href={u({
            level: 'national',
            comp: undefined,
            country: undefined,
            team: undefined,
            page: undefined,
          })}
          className={tab(level === 'national')}
        >
          International (national teams)
        </Link>
      </nav>
      {(countries.length > 1 || seasons.length > 1) && (
        <form action="/sports/players" className="mb-2 flex flex-wrap gap-2">
          <input type="hidden" name="sport" value={sport?.slug ?? ''} />
          <input type="hidden" name="level" value={level} />
          {countries.length > 1 && (
            <select
              name="country"
              defaultValue={country ?? ''}
              className={`${sel} sm:w-44`}
              aria-label="Country"
            >
              <option value="">All countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
          {seasons.length > 1 && (
            <select
              name="season"
              defaultValue={season ?? ''}
              className={`${sel} sm:w-44`}
              aria-label="Season"
            >
              <option value="">All seasons</option>
              {seasons.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
          <button className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">Apply</button>
        </form>
      )}
      <nav className="mb-3 flex flex-wrap gap-1" aria-label="Competition">
        {list.map((c) => (
          <Link
            key={c.id}
            href={u({ comp: String(c.id), team: undefined, pos: undefined, page: undefined })}
            title={c.name}
            className={tab(c.id === active?.id && view !== 'career')}
          >
            {shortComp(c.name, c.shortName)}
          </Link>
        ))}
      </nav>
      <nav className="mb-5 flex gap-1 overflow-x-auto border-t border-rule pt-1" aria-label="View">
        {views.map(([v, l]) => (
          <Link key={v} href={u({ view: v, page: undefined })} className={tab(v === view)}>
            {l}
          </Link>
        ))}
      </nav>

      {!active ? (
        <p className="kicker">
          No competition is ticked to show on the analysis pages for this sport and level.
        </p>
      ) : view === 'career' ? (
        <>
          <p className="mb-4 max-w-2xl text-sm text-neutral-600">
            Every national-team match in {sport.name}, all competitions together. A squad record
            linked with <em>Same person as</em> is combined, so a rugby player in both the 15s and
            the 7s sides is one row.
          </p>
          {careerRows.length === 0 ? (
            <p className="kicker">No national-team player has recorded events yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink text-left">
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">Player</th>
                    <th className="py-2 pr-3">Country and side</th>
                    <th className="py-2 pr-3">Formats</th>
                    <th className={th}>{label}</th>
                    <th className={th}>Assists</th>
                    <th className={th}>Yellow</th>
                    <th className={th}>Red</th>
                  </tr>
                </thead>
                <tbody>
                  {careerRows.slice(0, 200).map((r, i) => (
                    <tr key={r.name + i} className="border-b border-rule">
                      <td className="py-2 pr-3">{i + 1}</td>
                      <td className="py-2 pr-3 font-bold">{r.name}</td>
                      <td className="py-2 pr-3">{[...r.teams].join(', ')}</td>
                      <td className="py-2 pr-3">{[...r.formats].join(', ') || '-'}</td>
                      <td className={`${th} font-bold`}>{score(r.s)}</td>
                      <td className={th}>{r.s.assists}</td>
                      <td className={th}>{r.s.yellow}</td>
                      <td className={th}>{r.s.red}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <>
          <KpiStrip
            items={[
              { label: 'Competition', value: shortComp(active.name, active.shortName) },
              { label: 'Players', value: sorted.length },
              { label: label, value: sorted.reduce((n, p) => n + score(of(p.id)), 0) },
              { label: 'Cards', value: sorted.reduce((n, p) => n + cards(of(p.id)), 0) },
            ]}
          />
          {view === 'players' && (
            <>
              <form
                action="/sports/players"
                className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-6"
              >
                {Object.entries(keep)
                  .filter(([k]) => k !== 'view')
                  .map(([k, v]) => (
                    <input key={k} type="hidden" name={k} value={String(v ?? '')} />
                  ))}
                <input type="hidden" name="view" value="players" />
                <input name="q" defaultValue={q} placeholder="Search player" className={sel} />
                <select name="team" defaultValue={teamPick ?? ''} className={sel} aria-label="Team">
                  <option value="">All teams</option>
                  {teamList.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.displayName || t.name}
                    </option>
                  ))}
                </select>
                <select name="pos" defaultValue={pos ?? ''} className={sel} aria-label="Position">
                  <option value="">All positions</option>
                  {POS.map((c) => (
                    <option key={c} value={c}>
                      {c} · {POS_NAME[c]}
                    </option>
                  ))}
                </select>
                <select
                  name="gender"
                  defaultValue={gender ?? ''}
                  className={sel}
                  aria-label="Gender"
                >
                  <option value="">All genders</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
                <select name="sort" defaultValue={sort} className={sel} aria-label="Sort">
                  <option value="name">Sort by name</option>
                  <option value="score">Sort by {label.toLowerCase()}</option>
                  <option value="cards">Sort by cards</option>
                </select>
                <div className="flex items-center gap-4">
                  <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">
                    Filter
                  </button>
                  {filtered && (
                    <Link
                      href={u({
                        team: undefined,
                        pos: undefined,
                        gender: undefined,
                        q: undefined,
                        sort: undefined,
                        page: undefined,
                      })}
                      className="kicker underline"
                    >
                      Clear
                    </Link>
                  )}
                </div>
              </form>
              {sorted.length === 0 ? (
                <p className="kicker">
                  No players match. Players appear once their team has a finished match in this
                  competition and squad players.
                </p>
              ) : (
                <>
                  <div className="mb-4 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-ink text-left">
                          <th className="py-2 pr-3">Player</th>
                          <th className="py-2 pr-3">Team</th>
                          <th className={th}>No.</th>
                          <th className="py-2 pr-3">Pos</th>
                          <th className={th}>{label}</th>
                          {rugby && <th className={th}>Conv</th>}
                          {rugby && <th className={th}>Pens</th>}
                          {rugby && <th className={th}>DG</th>}
                          <th className={th}>OG</th>
                          <th className={th}>Assists</th>
                          <th className={th}>Yellow</th>
                          <th className={th}>Red</th>
                        </tr>
                      </thead>
                      <tbody>
                        {shown.map((p) => {
                          const s = of(p.id)
                          return (
                            <tr key={p.id} className="border-b border-rule">
                              <td className="py-2 pr-3 font-bold"><Link href={`/sports/players/${p.id}`} className="transition-colors hover:text-accent hover:underline">{p.name}</Link></td>
                              <td className="py-2 pr-3">{tname(p)}</td>
                              <td className={th}>{p.shirtNumber ?? '-'}</td>
                              <td className="py-2 pr-3">
                                <abbr title={POS_NAME[p.position] ?? ''}>{p.position ?? '-'}</abbr>
                              </td>
                              <td className={`${th} font-bold`}>{score(s)}</td>
                              {rugby && <td className={th}>{s.conv}</td>}
                              {rugby && <td className={th}>{s.pk}</td>}
                              {rugby && <td className={th}>{s.dg}</td>}
                              <td className={th}>{s.og}</td>
                              <td className={th}>{s.assists}</td>
                              <td className={th}>{s.yellow}</td>
                              <td className={th}>{s.red}</td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                  {pages > 1 && (
                    <div className="flex items-center justify-between">
                      <Link
                        href={u({ page: String(Math.max(1, page - 1)) })}
                        className="kicker border border-ink px-3 py-2"
                      >
                        &larr; Previous
                      </Link>
                      <span className="kicker">
                        Page {page} of {pages}
                      </span>
                      <Link
                        href={u({ page: String(Math.min(pages, page + 1)) })}
                        className="kicker border border-ink px-3 py-2"
                      >
                        Next &rarr;
                      </Link>
                    </div>
                  )}
                </>
              )}
            </>
          )}
          {view === 'top' && (
            <ChartCard
              id="top"
              title={rugby ? 'Top try scorers' : 'Top scorers'}
              what={`Players with the most ${label.toLowerCase()} in ${active.name}. Own goals do not count.`}
              how="A longer bar means more. Hover a bar for rank and share; use the sort buttons to reorder."
              quick={
                withScore[0]
                  ? `${withScore[0].p.name} (${tname(withScore[0].p)}) leads with ${score(withScore[0].s)}.`
                  : undefined
              }
              rows={withScore.map(({ p, s }) => ({
                label: String(p.name),
                value: score(s),
                note: tname(p),
              }))}
              max={15}
              empty={`No ${label.toLowerCase()} are linked to a squad player yet. Pick the player from the squad on match events.`}
            />
          )}
          {view === 'charts' && (
            <>
              <ChartCard
                id="share"
                title={`Share of ${label.toLowerCase()} by team`}
                what={`How the ${label.toLowerCase()} credited to players split between teams.`}
                how="Hover or tap a slice or a name: the centre shows the count and share."
                kicker="Donut"
              >
                <Donut segments={shareRows} name="Share by team" unit={label.toLowerCase()} />
              </ChartCard>
              <ChartCard
                id="mix"
                title="Squad make-up by position"
                what="How many players are goalkeepers, defenders, midfielders and forwards."
                how="Hover a slice. Set positions on squad players to shrink the not-set slice."
                kicker="Donut"
              >
                <Donut
                  segments={[...mix.entries()].map(([label, value]) => ({ label, value }))}
                  name="Squad by position"
                  unit="players"
                />
              </ChartCard>
              <ChartCard
                id="cards"
                title="Cards by team"
                what="Yellow and red cards credited to players, by team."
                how="A longer bar means more cards."
                rows={cardRows}
                empty="No cards are linked to a squad player yet."
              />
              <ChartCard
                id="scatter"
                title={`${label} against cards`}
                what={`Each dot is a player: ${label.toLowerCase()} (across) against cards (up).`}
                how="The dashed lines are the medians. Top right scores a lot and is booked a lot; bottom right scores a lot and stays clean."
                kicker="Quadrants"
              >
                <Scatter
                  name="Scoring against cards"
                  xLabel={label}
                  yLabel="Cards"
                  quads={[
                    `Few ${label.toLowerCase()}, many cards`,
                    `Many ${label.toLowerCase()}, many cards`,
                    `Few ${label.toLowerCase()}, few cards`,
                    `Many ${label.toLowerCase()}, few cards`,
                  ]}
                  points={dots}
                />
              </ChartCard>
            </>
          )}
        </>
      )}
      <PageCharts page="players" slot="middle" className="mt-8" />
      <PageCharts page="players" slot="bottom" className="mt-8" />
    </div>
  )
}
