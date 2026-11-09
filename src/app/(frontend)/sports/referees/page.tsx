/**
 * sports/referees/page.tsx
 * /sports/referees: referee tracking from finished matches. Filters: competition, format, season,
 * games (men's or women's), gender of officials (female centre referee, at least one female
 * official, all-female crew, mixed crew...), team, referee gender and referee county. A breakdown
 * table counts the games in every crew type under the current filters; choosing one shows the
 * number of games and lists them with every official and their gender. A gender summary and a role
 * table compare male and female referees. The referee table shows matches officiated, matches as
 * centre referee (CR), men's and women's games, cards, penalties and cards per CR match. Choosing
 * a team lists the referees who officiated it. Choosing a referee (?ref=ID) adds their roles,
 * results, teams, grounds and cards per month. Cards and penalties are the events staff entered,
 * and count for the centre referee.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { SubTabs, COACH_TABS, REF_TABS } from '@/components/SubTabs'
import type { Where } from 'payload'
import { BarList } from '@/components/BarList'
import { getPayloadClient } from '@/lib/articles'
import { COMPETITION_FORMATS, OFFICIAL_ROLES } from '@/lib/matchLists'
import {
  CREW_FILTERS,
  cardsOf,
  crewCounts,
  crewMatches,
  genderSummary,
  involvesTeam,
  matchGender,
  monthlyCards,
  refereeStats,
  roleByGender,
  stadiumsOfReferee,
  teamKey,
  teamsOfReferee,
} from '@/lib/refereeStats'
import { seasonOf } from '@/lib/season'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Referees',
  description:
    'Referee appointments, teams officiated, cards and penalties through the season, by referee gender.',
  path: '/sports/referees',
})

const sel = 'w-full border border-ink p-2 text-sm'
const per = (n: number, d: number) => (d ? Math.round((n / d) * 100) / 100 : 0)
const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 1000) / 10}%` : '-')
const REF_GENDERS = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
]
const GAMES = [
  { label: "Men's games", value: 'men' },
  { label: "Women's games", value: 'women' },
]
const refGender = (g: string | null) => (g === 'male' ? 'Male' : g === 'female' ? 'Female' : '-')
const groupLabel = (g: string | null) =>
  g === 'male' ? 'Male referees' : g === 'female' ? 'Female referees' : 'Gender not set'
const roleLabel = (k: string) => OFFICIAL_ROLES.find((r) => r.value === k)?.label ?? k
const roleOrder = (k: string) => {
  const i = OFFICIAL_ROLES.findIndex((r) => r.value === k)
  return i === -1 ? 99 : i
}
const th = 'py-2 pr-3 text-right'
const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Africa/Nairobi',
  })
const gMark = (g: unknown) => (g === 'male' ? 'M' : g === 'female' ? 'F' : '?')
const GAME_LIST_LIMIT = 100

/** "CR Jane Doe (F) · AR1 John Roe (M)", in the usual roster order. */
function crewText(m: any): string {
  return (m.officials ?? [])
    .filter((o: any) => o.person && typeof o.person === 'object')
    .sort((a: any, b: any) => roleOrder(a.role) - roleOrder(b.role))
    .map((o: any) => `${String(o.role).toUpperCase()} ${o.person.name} (${gMark(o.person.gender)})`)
    .join(' · ')
}

export default async function RefereesPage({
  searchParams,
}: {
  searchParams: Promise<{
    competition?: string
    format?: string
    season?: string
    gender?: string
    games?: string
    officials?: string
    team?: string
    county?: string
    ref?: string
  }>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const comps = (
    await payload.find({ collection: 'competitions', sort: 'name', limit: 500, depth: 0 })
  ).docs as any[]

  const compId = Number(sp.competition) || undefined
  const format = COMPETITION_FORMATS.find((f) => f.value === sp.format)?.value
  const gender = REF_GENDERS.find((g) => g.value === sp.gender)?.value
  const games = GAMES.find((g) => g.value === sp.games)?.value
  const crew = CREW_FILTERS.find((c) => c.value === sp.officials)?.value
  const scopeIds = compId
    ? [compId]
    : format
      ? comps.filter((c) => c.format === format).map((c) => c.id)
      : null

  const and: Where[] = [{ status: { equals: 'finished' } }]
  if (scopeIds) and.push({ competition: { in: scopeIds.length ? scopeIds : [-1] } })
  const all = (
    await payload.find({
      collection: 'matches',
      where: { and },
      limit: 5000,
      pagination: false,
      depth: 1,
    })
  ).docs as any[]
  const withOfficials = all.map((m) => ({ ...m, officials: (m.officials ?? []).filter((o: any) => o.role === 'cr') })).filter((m) => (m.officials ?? []).length)

  const seasons = [...new Set(withOfficials.map((m) => seasonOf(m.kickoff)))].sort().reverse()
  const season = sp.season && seasons.includes(sp.season) ? sp.season : undefined
  const bySeason = season
    ? withOfficials.filter((m) => seasonOf(m.kickoff) === season)
    : withOfficials
  const byGames = games ? bySeason.filter((m) => matchGender(m) === games) : bySeason

  // teams that appear in the matches left after the filters above
  const teamNames = new Map<string, string>()
  for (const m of byGames)
    for (const n of [m.home, m.away]) {
      const k = teamKey(n)
      if (k && !teamNames.has(k)) teamNames.set(k, String(n).trim())
    }
  const teamList = [...teamNames.entries()].sort((x, y) => x[1].localeCompare(y[1]))
  const team = sp.team && teamNames.has(sp.team) ? sp.team : undefined
  const base = team ? byGames.filter((m) => involvesTeam(m, team)) : byGames

  // the crew breakdown counts every crew type under the filters so far; the filter then narrows
  const crewSummary = crewCounts(base)
  const matches = crew ? base.filter((m) => crewMatches(m, crew)) : base
  const crewLabel = CREW_FILTERS.find((c) => c.value === crew)?.label
  const gameList = crew
    ? [...matches].sort((a, b) => String(b.kickoff).localeCompare(String(a.kickoff)))
    : []

  const allRows = refereeStats(matches)
  const counties = [...new Set(allRows.map((r) => r.county).filter(Boolean))].sort()
  const county = sp.county && counties.includes(sp.county) ? sp.county : undefined
  const scoped = county ? allRows.filter((r) => r.county === county) : allRows
  const rows = gender ? scoped.filter((r) => r.gender === gender) : scoped
  // these two stay unfiltered by referee gender so male and female can be compared
  const summary = genderSummary(scoped)
  const totalCentre = summary.reduce((n, g) => n + g.centre, 0)
  const genderRoles = roleByGender(scoped).sort((x, y) => roleOrder(x.role) - roleOrder(y.role))
  const anyUnset = summary.some((g) => g.gender === null)

  const refId = Number(sp.ref) || undefined
  const chosen = rows.find((r) => r.id === refId)
  const cardsPerMatch = rows
    .filter((r) => r.centre > 0)
    .map((r) => ({
      label: r.name,
      value: per(cardsOf(r), r.centre),
      note: `${r.centre} match${r.centre === 1 ? '' : 'es'} as centre referee`,
    }))
    .sort((x, y) => y.value - x.value)

  const link = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({
      competition: compId ? String(compId) : undefined,
      format,
      season,
      gender,
      games,
      officials: crew,
      team,
      county,
      ...p,
    }).forEach(([k, v]) => v && u.set(k, v))
    const s = u.toString()
    return s ? `/sports/referees?${s}` : '/sports/referees'
  }

  const teamRows = chosen ? teamsOfReferee(matches, chosen.id) : []
  const grounds = chosen ? stadiumsOfReferee(matches, chosen.id) : []
  const roleRows = chosen
    ? Object.entries(chosen.roles)
        .map(([k, n]) => ({ label: roleLabel(k), value: n }))
        .sort((x, y) => y.value - x.value)
    : []
  const filtered = Boolean(compId || format || season || gender || games || crew || team || county)

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">Referees</h1>
      <SubTabs tabs={REF_TABS} current="overview" />
      <p className="mb-4 max-w-2xl text-neutral-700">
        Appointments, teams officiated, cards and penalties from the matches we cover. Count games
        by the gender of their officials, and compare male and female referees. Cards and penalties
        count for the centre referee.
      </p>

      <form action="/sports/referees" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
        <select
          name="games"
          defaultValue={games ?? ''}
          className={sel}
          aria-label="Games played by"
        >
          <option value="">Men's and women's games</option>
          {GAMES.map((g) => (
            <option key={g.value} value={g.value}>
              {g.label}
            </option>
          ))}
        </select>
        <select
          name="officials"
          defaultValue={crew ?? ''}
          className={sel}
          aria-label="Gender of officials"
        >
          <option value="">Any officials</option>
          {CREW_FILTERS.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <select name="team" defaultValue={team ?? ''} className={sel} aria-label="Team officiated">
          <option value="">Any team</option>
          {teamList.map(([k, n]) => (
            <option key={k} value={k}>
              {n}
            </option>
          ))}
        </select>
        <select
          name="gender"
          defaultValue={gender ?? ''}
          className={sel}
          aria-label="Referee gender"
        >
          <option value="">All referees</option>
          {REF_GENDERS.map((g) => (
            <option key={g.value} value={g.value}>
              {g.label} referees
            </option>
          ))}
        </select>
        <select
          name="county"
          defaultValue={county ?? ''}
          className={sel}
          aria-label="Referee county"
        >
          <option value="">All counties</option>
          {counties.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-4">
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
          {filtered && (
            <Link href="/sports/referees" className="kicker underline">
              Clear
            </Link>
          )}
        </div>
      </form>

      {crewSummary.total === 0 ? (
        <p className="kicker">No finished matches with officials match these filters.</p>
      ) : (
        <>
          {team && (
            <p className="kicker mb-3 text-neutral-500">
              Showing only matches involving {teamNames.get(team)}. The Matches column is how often
              each referee officiated that team.
            </p>
          )}

          <section className="mb-8 overflow-x-auto">
            <h2 className="kicker mb-2">Games by gender of officials</h2>
            <table className="w-full max-w-2xl text-sm">
              <thead>
                <tr className="border-b border-ink text-left">
                  <th className="py-2 pr-3">Officials</th>
                  <th className={th}>Games</th>
                  <th className={th}>Share of games</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-rule">
                  <td className="py-2 pr-3">
                    <Link
                      href={link({ officials: undefined, ref: undefined })}
                      className={crew ? 'underline' : 'font-bold'}
                    >
                      All games with officials entered
                    </Link>
                  </td>
                  <td className="py-2 pr-3 text-right">{crewSummary.total}</td>
                  <td className="py-2 pr-3 text-right">-</td>
                </tr>
                {crewSummary.rows.map((c) => (
                  <tr key={c.value} className="border-b border-rule">
                    <td className="py-2 pr-3">
                      <Link
                        href={link({ officials: c.value, ref: undefined })}
                        className={crew === c.value ? 'font-bold' : 'underline'}
                      >
                        {c.label}
                      </Link>
                    </td>
                    <td className="py-2 pr-3 text-right font-bold">{c.games}</td>
                    <td className="py-2 pr-3 text-right">{pct(c.games, crewSummary.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="kicker mt-2 text-neutral-500">
              A game can be in several rows, for example a female centre referee with a male
              assistant is in "Female centre referee", "At least one female official" and "Mixed
              crew".
              {crewSummary.unsetGames > 0
                ? ` ${crewSummary.unsetGames} game${crewSummary.unsetGames === 1 ? ' has' : 's have'} an official whose gender is not set, so those games are only counted for the genders that are known.`
                : ''}
              {crewSummary.noCrGames > 0
                ? ` ${crewSummary.noCrGames} game${crewSummary.noCrGames === 1 ? ' has' : 's have'} no centre referee entered, so ${crewSummary.noCrGames === 1 ? 'it is' : 'they are'} left out of the centre referee rows.`
                : ''}
            </p>
          </section>

          {crew && (
            <section className="mb-8">
              <p className="kicker text-neutral-500">{crewLabel}</p>
              <p className="headline text-5xl">
                {matches.length} game{matches.length === 1 ? '' : 's'}
              </p>
              {matches.length > 0 ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-ink text-left">
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 pr-3">Competition</th>
                        <th className="py-2 pr-3">Match</th>
                        <th className="py-2 pr-3">Officials (M male, F female, ? not set)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {gameList.slice(0, GAME_LIST_LIMIT).map((m) => (
                        <tr key={m.id} className="border-b border-rule align-top">
                          <td className="whitespace-nowrap py-2 pr-3">{day(m.kickoff)}</td>
                          <td className="py-2 pr-3">
                            {m.competition && typeof m.competition === 'object'
                              ? m.competition.name
                              : '-'}
                          </td>
                          <td className="py-2 pr-3 font-bold">
                            {m.home} {m.homeScore ?? ''}–{m.awayScore ?? ''} {m.away}
                          </td>
                          <td className="py-2 pr-3">{crewText(m)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {gameList.length > GAME_LIST_LIMIT && (
                    <p className="kicker mt-2 text-neutral-500">
                      Showing the latest {GAME_LIST_LIMIT} of {gameList.length} games.
                    </p>
                  )}
                </div>
              ) : (
                <p className="kicker mt-2">No games match.</p>
              )}
            </section>
          )}

          {rows.length === 0 ? (
            <p className="kicker">No referees match these filters.</p>
          ) : (
            <>
              <section className="mb-8 overflow-x-auto">
                <h2 className="kicker mb-2">Male and female referees</h2>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-ink text-left">
                      <th className="py-2 pr-3">Group</th>
                      {[
                        'Referees',
                        'Appointments',
                        "Men's games",
                        "Women's games",
                        'As CR',
                        'Share of CR matches',
                        'Yellow',
                        '2nd yellow',
                        'Red',
                        'Cards / CR match',
                      ].map((h) => (
                        <th key={h} className={th}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {summary.map((g) => (
                      <tr key={g.gender ?? 'unset'} className="border-b border-rule">
                        <td className="py-2 pr-3 font-bold">{groupLabel(g.gender)}</td>
                        {[
                          g.referees,
                          g.appointments,
                          g.men,
                          g.women,
                          g.centre,
                          pct(g.centre, totalCentre),
                          g.yellow,
                          g.secondYellow,
                          g.red,
                          g.centre ? per(g.yellow + g.secondYellow + g.red, g.centre) : '-',
                        ].map((v, i) => (
                          <td key={i} className="py-2 pr-3 text-right">
                            {v}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              {genderRoles.length > 0 && (
                <section className="mb-8 overflow-x-auto">
                  <h2 className="kicker mb-2">Appointments by role and referee gender</h2>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-ink text-left">
                        <th className="py-2 pr-3">Role</th>
                        {['Male', 'Female', 'Gender not set', 'Total', "Women's share"].map((h) => (
                          <th key={h} className={th}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {genderRoles.map((r) => (
                        <tr key={r.role} className="border-b border-rule">
                          <td className="py-2 pr-3 font-bold">{roleLabel(r.role)}</td>
                          <td className="py-2 pr-3 text-right">
                            {r.male} ({pct(r.male, r.total)})
                          </td>
                          <td className="py-2 pr-3 text-right">
                            {r.female} ({pct(r.female, r.total)})
                          </td>
                          <td className="py-2 pr-3 text-right">{r.unset}</td>
                          <td className="py-2 pr-3 text-right">{r.total}</td>
                          <td className="py-2 pr-3 text-right font-bold">
                            {pct(r.female, r.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="kicker mt-2 text-neutral-500">
                    Each cell counts appointments in that role, and the percentage is its share of
                    all appointments in that role.
                    {anyUnset
                      ? ' Some referees have no gender set, so the male and female shares are understated until it is entered.'
                      : ''}
                  </p>
                </section>
              )}

              <section className="mb-8 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-ink text-left">
                      <th className="py-2 pr-3">Referee</th>
                      <th className="py-2 pr-3">Gender</th>
                      <th className="py-2 pr-3">County</th>
                      {[
                        'Matches',
                        'As CR',
                        "Men's",
                        "Women's",
                        'Yellow',
                        '2nd yellow',
                        'Red',
                        'Pens',
                        'Cards / CR match',
                      ].map((h) => (
                        <th key={h} className={th}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id} className="border-b border-rule">
                        <td className="py-2 pr-3 font-bold">
                          <Link href={link({ ref: String(r.id) })} className="underline">
                            {r.name}
                          </Link>
                        </td>
                        <td className="py-2 pr-3">{refGender(r.gender)}</td>
                        <td className="py-2 pr-3">{r.county || '-'}</td>
                        {[
                          r.matches,
                          r.centre,
                          r.menMatches,
                          r.womenMatches,
                          r.yellow,
                          r.secondYellow,
                          r.red,
                          r.penalties,
                          r.centre ? per(cardsOf(r), r.centre) : '-',
                        ].map((v, i) => (
                          <td key={i} className="py-2 pr-3 text-right">
                            {v}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <BarList title="Cards per match as centre referee" rows={cardsPerMatch} />

              {chosen && (
                <section className="mt-8 border-t-4 border-ink pt-4">
                  <h2 className="headline mb-1 text-3xl">{chosen.name}</h2>
                  <p className="kicker mb-4 text-neutral-500">
                    {[
                      refGender(chosen.gender) !== '-' ? refGender(chosen.gender) : '',
                      chosen.county,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    {chosen.gender || chosen.county ? ' · ' : ''}
                    {chosen.matches} matches · {chosen.centre} as centre referee ·{' '}
                    {chosen.menMatches} men's and {chosen.womenMatches} women's
                  </p>

                  <div className="mb-6 overflow-x-auto">
                    <table className="w-full max-w-xl text-sm">
                      <tbody>
                        {[
                          [
                            'Home wins / draws / away wins (CR matches)',
                            `${chosen.homeWins} / ${chosen.draws} / ${chosen.awayWins}`,
                          ],
                          ['Goals per CR match', String(per(chosen.goals, chosen.scoredCentre))],
                          [
                            'Penalties awarded per CR match',
                            `${per(chosen.penalties, chosen.centre)} (${chosen.penalties} total, ${chosen.penaltiesMissed} missed)`,
                          ],
                          [
                            'Cards per CR match',
                            `${per(cardsOf(chosen), chosen.centre)} (${chosen.yellow} yellow, ${chosen.secondYellow} second yellow, ${chosen.red} red)`,
                          ],
                        ].map(([k, v]) => (
                          <tr key={k} className="border-b border-rule">
                            <td className="py-2 pr-3">{k}</td>
                            <td className="py-2 text-right font-bold">{v}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <BarList title="Appointments by role" rows={roleRows} />

                  {teamRows.length > 0 && (
                    <div className="my-8 overflow-x-auto">
                      <h3 className="kicker mb-2">Teams officiated</h3>
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-ink text-left">
                            <th className="py-2 pr-3">Team</th>
                            {[
                              'Matches',
                              'Home',
                              'Away',
                              'As CR',
                              'W',
                              'D',
                              'L',
                              'Yellow',
                              '2nd yellow',
                              'Red',
                            ].map((h) => (
                              <th key={h} className={th}>
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {teamRows.map((t) => (
                            <tr key={t.key} className="border-b border-rule">
                              <td className="py-2 pr-3 font-bold">
                                <Link
                                  href={link({ team: t.key, ref: String(chosen.id) })}
                                  className="underline"
                                >
                                  {t.name}
                                </Link>
                              </td>
                              {[
                                t.matches,
                                t.home,
                                t.away,
                                t.centre,
                                t.won,
                                t.drawn,
                                t.lost,
                                t.yellow,
                                t.secondYellow,
                                t.red,
                              ].map((v, i) => (
                                <td key={i} className="py-2 pr-3 text-right">
                                  {v}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <p className="kicker mt-2 text-neutral-500">
                        Matches, home and away count every role. W, D, L and the cards are for that
                        team in matches where this referee was centre referee.
                      </p>
                    </div>
                  )}

                  {grounds.length > 0 && (
                    <BarList
                      title="Grounds worked at"
                      rows={grounds.map((g) => ({ label: g.name, value: g.matches }))}
                    />
                  )}

                  <div className="mt-8">
                    <BarList
                      title="Cards per month (centre referee matches)"
                      rows={monthlyCards(matches, chosen.id).map((m) => ({
                        label: m.month,
                        value: m.cards,
                      }))}
                    />
                  </div>
                </section>
              )}
            </>
          )}
        </>
      )}
      <p className="kicker mt-6 text-neutral-500">
        Figures come from the events entered on each match, so a match with no events entered counts
        as zero cards. A game counts as men's or women's by its home team's gender, or its
        competition's gender if the team has none set. Appointments count every official, so one
        match adds to each referee who worked it. Crew counts only reflect the officials entered on
        each match. Pens are penalties awarded, scored or missed. Referees with no gender set appear
        only under All referees.
      </p>
    </div>
  )
}


