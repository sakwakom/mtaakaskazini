/**
 * sports/teams/page.tsx
 * /sports/teams: how many teams each county has, per league and in total. A team takes part in a
 * competition when it appears in that competition's matches (scheduled or played). Filters: SPORT
 * (Football, Rugby, Basketball...), competition format (league, cup, tournament, friendly), season,
 * one competition, and men's or women's teams. Choosing a sport limits the competitions and the
 * registered teams to that sport. With no filter, the "In competitions" column is the total across
 * all leagues, cups and tournaments (each team counted once). When 12 or fewer competitions are in
 * scope, a column per competition shows the teams each county has in it. Choosing a county
 * (?county=) lists its teams, the competitions they play in, and links to their players, coaches
 * and stadium usage. Teams with no county set, and teams from outside Kenya, have their own rows.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import type { Where } from 'payload'
import { BarList } from '@/components/BarList'
import { PageCharts } from '@/components/PageCharts'
import { getPayloadClient } from '@/lib/articles'
import { COMPETITION_FORMATS } from '@/lib/matchLists'
import { pageMeta } from '@/lib/seo'
import { NOT_SET, countyTable, participation, teamsInCounty } from '@/lib/teamCounties'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Teams by county',
  description:
    'How many teams each Kenyan county has in every league, cup and tournament, by sport, and in total.',
  path: '/sports/teams',
})

const sel = 'w-full border border-ink p-2 text-sm'
const th = 'py-2 pr-3 text-right'
const MAX_COLS = 12
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const GENDERS = [
  { label: "Men's teams", value: 'men' as const },
  { label: "Women's teams", value: 'women' as const },
]

export default async function TeamsByCountyPage({
  searchParams,
}: {
  searchParams: Promise<{
    sport?: string
    competition?: string
    format?: string
    season?: string
    gender?: string
    county?: string
  }>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const [sports, allComps] = await Promise.all([
    payload
      .find({ collection: 'sports', sort: 'name', limit: 100, depth: 0 })
      .then((r) => r.docs as any[]),
    payload
      .find({ collection: 'competitions', sort: 'name', limit: 500, depth: 0 })
      .then((r) => r.docs as any[]),
  ])

  const sportDoc = sports.find((s) => String(s.id) === sp.sport)
  const sportId = sportDoc ? String(sportDoc.id) : undefined
  // choosing a sport limits the competitions offered to that sport
  const comps = allComps.filter((c) => (!sportId || String(idOf(c.sport)) === sportId) && (c.scope ?? 'national') === 'national' && (c.participants ?? 'clubs') === 'clubs' && (!String(c.country ?? '').trim() || /kenya/i.test(String(c.country))))

  const format = COMPETITION_FORMATS.find((f) => f.value === sp.format)?.value
  const seasons = [...new Set(comps.map((c) => String(c.season ?? '').trim()).filter(Boolean))]
    .sort()
    .reverse()
  const season = sp.season && seasons.includes(sp.season) ? sp.season : undefined
  const compId = comps.find((c) => String(c.id) === sp.competition)?.id as number | undefined
  const gender = GENDERS.find((g) => g.value === sp.gender)?.value

  const scope = comps.filter(
    (c) =>
      (!compId || c.id === compId) &&
      (!format || c.format === format) &&
      (!season || String(c.season ?? '').trim() === season),
  )
  const scopeIds = scope.map((c) => String(c.id))

  const [teams, matches] = await Promise.all([
    payload
      .find({ collection: 'teams', limit: 5000, pagination: false, depth: 0 })
      .then((r) => r.docs as any[]),
    scope.length
      ? payload
          .find({
            collection: 'matches',
            where: { competition: { in: scope.map((c) => c.id) } } as Where,
            select: { competition: true, home: true, away: true },
            limit: 20000,
            pagination: false,
            depth: 0,
          })
          .then((r) => r.docs as any[])
      : Promise.resolve([] as any[]),
  ])

  const part = participation(matches)
  const rows = countyTable(teams, part, scopeIds, gender, sportId)
  const compNames = new Map<string, string>(comps.map((c) => [String(c.id), String(c.name)]))
  const showCols = scope.length > 0 && scope.length <= MAX_COLS
  const noSport = teams.filter((t) => !idOf(t.sport)).length

  const county = sp.county && rows.some((r) => r.county === sp.county) ? sp.county : undefined
  const countyTeams = county
    ? teamsInCounty(teams, part, compNames, scopeIds, county, gender, sportId)
    : []

  const totalRegistered = rows.reduce((n, r) => n + r.registered, 0)
  const totalIn = rows.reduce((n, r) => n + r.inScope, 0)
  const noCounty = rows.find((r) => r.county === NOT_SET)
  const colTotal = (id: string) => rows.reduce((n, r) => n + (r.byComp[id] ?? 0), 0)

  const link = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({
      sport: sportId,
      competition: compId ? String(compId) : undefined,
      format,
      season,
      gender,
      ...p,
    }).forEach(([k, v]) => v && u.set(k, v))
    const s = u.toString()
    return s ? `/sports/teams?${s}` : '/sports/teams'
  }
  const filtered = Boolean(sportId || compId || format || season || gender)

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        Teams by county
      </h1>
      <p className="mb-4 max-w-2xl text-neutral-700">
        How many teams each county has in every league, cup and tournament, and in total. Pick a
        sport to count only that sport's teams and competitions. A team counts for a competition
        when it is on that competition's fixtures or results.
      </p>
      <PageCharts page="teams" slot="top" className="mb-6" />

      <form action="/sports/teams" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <select name="sport" defaultValue={sportId ?? ''} className={sel} aria-label="Sport">
          <option value="">All sports</option>
          {sports.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          name="competition"
          defaultValue={compId ?? ''}
          className={sel}
          aria-label="Competition"
        >
          <option value="">All competitions</option>
          {comps.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="format" defaultValue={format ?? ''} className={sel} aria-label="Format">
          <option value="">League, cup and more</option>
          {COMPETITION_FORMATS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <select name="season" defaultValue={season ?? ''} className={sel} aria-label="Season">
          <option value="">All seasons</option>
          {seasons.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select name="gender" defaultValue={gender ?? ''} className={sel} aria-label="Teams">
          <option value="">Men's and women's teams</option>
          {GENDERS.map((g) => (
            <option key={g.value} value={g.value}>
              {g.label}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-4">
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
          {filtered && (
            <Link href="/sports/teams" className="kicker underline">
              Clear
            </Link>
          )}
        </div>
      </form>

      {scope.length === 0 ? (
        <p className="kicker">No competitions match these filters.</p>
      ) : rows.length === 0 ? (
        <p className="kicker">No teams match these filters.</p>
      ) : (
        <>
          <p className="kicker mb-3 text-neutral-500">
            {sportDoc ? `${sportDoc.name} · ` : ''}
            {scope.length} competition{scope.length === 1 ? '' : 's'} in view · {totalRegistered}{' '}
            registered team{totalRegistered === 1 ? '' : 's'} · {totalIn} taking part
            {noCounty && noCounty.registered > 0
              ? ` · ${noCounty.registered} with no county set`
              : ''}
          </p>

          <section className="mb-8 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink text-left">
                  <th className="py-2 pr-3">County</th>
                  <th className={th}>Registered teams</th>
                  <th className={th}>In competitions</th>
                  {showCols &&
                    scope.map((c) => (
                      <th key={c.id} className={th} title={c.name}>
                        <span className="inline-block max-w-[9rem] truncate align-bottom">
                          {c.name}
                        </span>
                      </th>
                    ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.county} className="border-b border-rule">
                    <td className="py-2 pr-3 font-bold">
                      <Link
                        href={link({ county: r.county === county ? undefined : r.county })}
                        className={r.county === county ? '' : 'underline'}
                      >
                        {r.county}
                      </Link>
                    </td>
                    <td className="py-2 pr-3 text-right">{r.registered}</td>
                    <td className="py-2 pr-3 text-right font-bold">{r.inScope}</td>
                    {showCols &&
                      scope.map((c) => (
                        <td key={c.id} className="py-2 pr-3 text-right">
                          {r.byComp[String(c.id)] ?? '-'}
                        </td>
                      ))}
                  </tr>
                ))}
                <tr className="border-t-2 border-ink font-bold">
                  <td className="py-2 pr-3">Total</td>
                  <td className="py-2 pr-3 text-right">{totalRegistered}</td>
                  <td className="py-2 pr-3 text-right">{totalIn}</td>
                  {showCols &&
                    scope.map((c) => (
                      <td key={c.id} className="py-2 pr-3 text-right">
                        {colTotal(String(c.id))}
                      </td>
                    ))}
                </tr>
              </tbody>
            </table>
            <p className="kicker mt-2 text-neutral-500">
              {showCols
                ? 'Each competition column counts the teams a county has in that competition. '
                : `Pick a format, a season or one competition to get a column per competition (shown when ${MAX_COLS} or fewer are in view). `}
              "In competitions" counts each team once, so with no filter it is the total across all
              leagues, cups and tournaments.
            </p>
          </section>

          <BarList
            title={`Teams taking part per county${rows.filter((r) => r.inScope > 0).length > 30 ? ' (top 30)' : ''}`}
            rows={rows
              .filter((r) => r.inScope > 0)
              .sort((a, b) => b.inScope - a.inScope || a.county.localeCompare(b.county))
              .slice(0, 30)
              .map((r) => ({
                label: r.county,
                value: r.inScope,
                note: `${r.registered} registered`,
              }))}
          />

          {county && (
            <section className="mt-8 border-t-4 border-ink pt-4">
              <h2 className="headline mb-1 text-3xl">{county}</h2>
              <p className="kicker mb-4 text-neutral-500">
                {countyTeams.length} team{countyTeams.length === 1 ? '' : 's'}
              </p>
              {countyTeams.length === 0 ? (
                <p className="kicker">No teams.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-ink text-left">
                        <th className="py-2 pr-3">Team</th>
                        <th className="py-2 pr-3">Men's or women's</th>
                        <th className="py-2 pr-3">Competitions in view</th>
                        <th className="py-2 pr-3">More</th>
                      </tr>
                    </thead>
                    <tbody>
                      {countyTeams.map((t) => (
                        <tr key={t.key} className="border-b border-rule align-top">
                          <td className="py-2 pr-3 font-bold"><Link href={`/sports/teams/${t.id}`} className="underline hover:text-accent">{t.name}</Link></td>
                          <td className="py-2 pr-3">
                            {t.gender === 'women' ? "Women's" : t.gender === 'men' ? "Men's" : '-'}
                          </td>
                          <td className="py-2 pr-3">
                            {t.competitions.length ? t.competitions.join(', ') : '-'}
                          </td>
                          <td className="py-2 pr-3">
                            {t.id && (
                              <>
                                <Link href={`/sports/players?team=${t.id}`} className="underline">
                                  Players
                                </Link>
                                {' · '}
                                <Link
                                  href={`/sports/coaches?team=${t.id}#team-history`}
                                  className="underline"
                                >
                                  Coaches
                                </Link>
                                {' · '}
                              </>
                            )}
                            <Link
                              href={`/sports/stadiums?team=${encodeURIComponent(t.key)}`}
                              className="underline"
                            >
                              Grounds
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </>
      )}
      <p className="kicker mt-6 text-neutral-500">
        A team's county is the one set on its team record, so teams without a county appear under
        "County not set" until it is filled in. Teams from outside Kenya appear under "Outside
        Kenya". Counts include scheduled fixtures as well as played matches.
        {sportId && noSport > 0
          ? ` ${noSport} older team${noSport === 1 ? ' has' : 's have'} no sport set yet: ${noSport === 1 ? 'it is' : 'they are'} counted only where ${noSport === 1 ? 'it appears' : 'they appear'} in this sport's competitions.`
          : ''}
      </p>
      <PageCharts page="teams" slot="middle" className="mt-8" />
      <PageCharts page="teams" slot="bottom" className="mt-8" />
    </div>
  )
}
