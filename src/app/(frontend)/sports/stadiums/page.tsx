/**
 * sports/stadiums/page.tsx
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { unstable_cache } from 'next/cache'
import Link from 'next/link'
import type { Where } from 'payload'
import { BarList } from '@/components/BarList'
import { PageCharts } from '@/components/PageCharts'
import { getPayloadClient } from '@/lib/articles'
import { matchCounty } from '@/lib/counties'
import { safeHttp } from '@/lib/events'
import { pageMeta } from '@/lib/seo'
import { AUTHORITY_TYPES, OWNERSHIP, labelOf } from '@/lib/stadiumLists'
import {
  MIN_SAMPLE,
  appearances,
  byRole,
  roleGaps,
  teamAppearances,
  teamGrounds,
  teamsAtGround,
  type Appearance,
  type Gap,
  type Rec,
} from '@/lib/stadiumPerformance'
import {
  MIN_ATTENDANCE_MATCHES,
  SHOW_ATTENDANCE_PUBLICLY,
  groundsOf,
  homeTeamsAt,
  monthlyUse,
  stadiumTotals,
  teamCompetitions,
  teamOptions,
  usageRows,
} from '@/lib/stadiumUsage'

export const revalidate = 300 // 5-minute cache for the page HTML

export const metadata = pageMeta({
  title: 'Stadiums',
  description:
    'How often each stadium is used, who manages it, and how teams perform at home, away and at neutral venues.',
  path: '/sports/stadiums',
})

const sel =
  'w-full border border-rule bg-paper p-2 text-sm rounded-sm focus:border-accent focus:outline-none transition-colors'
const PLAYED = ['finished', 'live', 'halftime']
const GENDERS = [
  { label: 'Men', value: 'men' },
  { label: 'Women', value: 'women' },
  { label: 'Mixed', value: 'mixed' },
]
const DAY = /^\d{4}-\d{2}-\d{2}$/

// Table Design System Classes
const tableHeaderRow =
  'border-b border-[#0b4a14] bg-[#0b4a14] text-white dark:border-[#031f06] dark:bg-[#031f06]'
const th =
  'py-2 px-2 text-right font-mono text-[10px] uppercase tracking-wider text-white/90 whitespace-nowrap'
const td = 'py-2 px-2 text-right font-mono text-[13px] tabular-nums whitespace-nowrap'

const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 1000) / 10}%` : '-')
const n0 = (n: number) => n.toLocaleString('en-US')
const cty = (c: string) => matchCounty(c) ?? String(c ?? '').trim()
const signed = (x: number) => (x > 0 ? `+${x.toFixed(2)}` : x.toFixed(2))
const wdl = (r: Rec) =>
  r.p ? `${r.w}-${r.d}-${r.l} (${(r.ppg ?? 0).toFixed(2)})${r.small ? '*' : ''}` : '-'
const gapText = (g: Gap) =>
  g ? `${signed(g.gap)}${g.reliable ? '' : ' (small sample)'}` : 'not enough matches'

function RoleTable({ title, list }: { title: string; list: Appearance[] }) {
  const rows = byRole(list)
  const gaps = roleGaps(rows)
  const heads = [
    'Used',
    'Played',
    'W',
    'D',
    'L',
    'GF',
    'GA',
    'GD',
    'Pts',
    'PPG',
    'Win %',
    'Goals for / game',
    'Goals against / game',
    'Clean sheets',
  ]
  return (
    <div className="mb-6 bg-paper border border-rule rounded-sm shadow-sm overflow-hidden">
      <h3 className="kicker p-4 bg-neutral-50 dark:bg-neutral-900 border-b border-rule">{title}</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-[13px] border-collapse whitespace-nowrap">
          <thead>
            <tr className={tableHeaderRow}>
              <th className="py-2 px-2 font-mono text-[10px] uppercase tracking-wider text-white/90 text-left">
                Role
              </th>
              {heads.map((h) => (
                <th key={h} className={th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const r = row.rec
              const cells: (string | number)[] = [
                r.used,
                `${r.p}${r.small && r.p > 0 ? '*' : ''}`,
                r.w,
                r.d,
                r.l,
                r.gf,
                r.ga,
                r.gd > 0 ? `+${r.gd}` : r.gd,
                r.pts,
                r.ppg ?? '-',
                r.winPct == null ? '-' : `${r.winPct}%`,
                r.gfpg ?? '-',
                r.gapg ?? '-',
                r.cs,
              ]
              return (
                <tr
                  key={row.role}
                  className={`border-b border-rule hover:bg-neutral-50 dark:hover:bg-neutral-900 ${row.role === 'all' ? 'font-bold bg-neutral-50/50 dark:bg-neutral-900/50' : ''}`}
                >
                  <td className="py-2 px-2 font-bold text-text whitespace-nowrap">{row.label}</td>
                  {cells.map((v, i) => (
                    <td key={i} className={`${td} text-neutral-700 dark:text-neutral-300`}>
                      {v}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="overflow-x-auto border-t border-rule">
        <table className="w-full max-w-xl text-[13px] whitespace-nowrap">
          <tbody>
            {[
              ['Home minus away (points per game)', gaps.homeVsAway],
              ['Home minus neutral (points per game)', gaps.homeVsNeutral],
              ['Neutral minus away (points per game)', gaps.neutralVsAway],
            ].map(([k, g]) => (
              <tr
                key={String(k)}
                className="border-b border-rule last:border-0 hover:bg-neutral-50 dark:hover:bg-neutral-900"
              >
                <td className="py-2 px-2 text-neutral-700 dark:text-neutral-300">{String(k)}</td>
                <td className="py-2 px-2 text-right font-mono font-bold text-text tabular-nums">
                  {gapText(g as Gap)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// THE CACHE MAGIC: This fetches up to 10,000 rows and merges them. We cache it for 5 mins.
const getCachedStadiumRows = unstable_cache(
  async (compId?: number, gender?: string) => {
    const payload = await getPayloadClient()
    const comps = (
      await payload.find({ collection: 'competitions', sort: 'name', limit: 500, depth: 0 })
    ).docs as any[]
    const scopeIds = compId
      ? [compId]
      : gender
        ? comps.filter((c) => c.gender === gender).map((c) => c.id)
        : null
    const scope: Where[] = scopeIds
      ? [{ competition: { in: scopeIds.length ? scopeIds : [-1] } }]
      : []

    const [matchesRes, reportsRes] = await Promise.all([
      payload.find({
        collection: 'matches',
        where: {
          and: [
            { status: { in: PLAYED } },
            { stadium: { exists: true } },
            { hidden: { not_equals: true } },
            ...scope,
          ],
        },
        select: {
          stadium: true,
          homeTeam: true,
          awayTeam: true,
          home: true,
          away: true,
          kickoff: true,
          competition: true,
          isNeutral: true,
          status: true,
          homeScore: true,
          awayScore: true,
          totalAttendance: true,
        },
        limit: 5000,
        pagination: false,
        depth: 1,
      }),
      payload.find({
        collection: 'gate-reports',
        where: { and: [{ match: { exists: false } }, { stadium: { exists: true } }, ...scope] },
        select: {
          stadium: true,
          club: true,
          opponent: true,
          homeAway: true,
          date: true,
          season: true,
          competition: true,
          totalAttendance: true,
        },
        limit: 5000,
        pagination: false,
        depth: 1,
      }),
    ])

    return usageRows(matchesRes.docs as any[], reportsRes.docs as any[])
  },
  ['stadium-usage-rows'],
  { revalidate: 300, tags: ['stadiums'] },
)

export default async function StadiumsPage({
  searchParams,
}: {
  searchParams: Promise<{
    competition?: string
    gender?: string
    season?: string
    from?: string
    to?: string
    county?: string
    ownership?: string
    authority?: string
    stadium?: string
    team?: string
  }>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const comps = (
    await payload.find({ collection: 'competitions', sort: 'name', limit: 500, depth: 0 })
  ).docs as any[]

  const compId = Number(sp.competition) || undefined
  const gender = GENDERS.find((g) => g.value === sp.gender)?.value
  const from = sp.from && DAY.test(sp.from) ? sp.from : undefined
  const to = sp.to && DAY.test(sp.to) ? sp.to : undefined

  // Fetch the heavy, cached data
  const all = await getCachedStadiumRows(compId, gender)

  const seasons = [...new Set(all.map((r) => r.season))].sort().reverse()
  const season = sp.season && seasons.includes(sp.season) ? sp.season : undefined
  const inPeriod = all.filter(
    (r) => (!season || r.season === season) && (!from || r.date >= from) && (!to || r.date <= to),
  )
  const counties = [...new Set(inPeriod.map((r) => cty(r.county)).filter(Boolean))].sort()
  const county = sp.county && counties.includes(sp.county) ? sp.county : undefined
  const ownership = OWNERSHIP.find((o) => o.value === sp.ownership)?.value
  const authority = AUTHORITY_TYPES.find((a) => a.value === sp.authority)?.value

  // Now filter the lightweight cached data in memory (this is instant)
  const rows = inPeriod.filter(
    (r) =>
      (!county || cty(r.county) === county) &&
      (!ownership || r.ownership === ownership) &&
      (!authority || r.authorityType === authority),
  )
  const apps = appearances(rows)
  const totals = stadiumTotals(rows)

  const stadiumId = Number(sp.stadium) || undefined
  const chosen = totals.find((s) => s.id === stadiumId)
  const chosenMeta = chosen ? rows.find((r) => r.stadiumId === chosen.id) : undefined
  const unused =
    stadiumId && !chosen
      ? ((await payload
          .findByID({ collection: 'stadiums', id: stadiumId, depth: 0 })
          .catch(() => null)) as any)
      : null

  const teamList = teamOptions(rows)
  const team = teamList.find((t) => t.key === sp.team)
  const grounds = team ? groundsOf(rows, team.key) : []
  const teamComps = team ? teamCompetitions(rows, team.key) : []
  const teamTotal = grounds.reduce((n, g) => n + g.matches, 0)
  const teamHome = grounds.reduce((n, g) => n + g.home, 0)
  const teamAway = grounds.reduce((n, g) => n + g.away, 0)
  const teamNeutral = grounds.reduce((n, g) => n + g.neutral, 0)
  const groundPerf = team ? teamGrounds(apps, team.key) : []
  const teamAll = team ? teamAppearances(apps, team.key) : []
  const teamAtChosen = team && chosen ? teamAppearances(apps, team.key, chosen.id) : []
  const atGround = chosen ? teamsAtGround(apps, chosen.id) : []

  const byAuthority = new Map<string, { name: string; stadiums: number; matches: number }>()
  for (const s of totals) {
    const name = s.authorityType
      ? labelOf(AUTHORITY_TYPES, s.authorityType)
      : s.ownership
        ? `${labelOf(OWNERSHIP, s.ownership)} (authority not set)`
        : 'Ownership not set'
    const e = byAuthority.get(name) ?? { name, stadiums: 0, matches: 0 }
    e.stadiums++
    e.matches += s.matches
    byAuthority.set(name, e)
  }
  const authorityRows = [...byAuthority.values()].sort(
    (a, b) => b.matches - a.matches || a.name.localeCompare(b.name),
  )

  const link = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({
      competition: compId ? String(compId) : undefined,
      gender,
      season,
      from,
      to,
      county,
      ownership,
      authority,
      stadium: chosen ? String(chosen.id) : undefined,
      team: team?.key,
      ...p,
    }).forEach(([k, v]) => v && u.set(k, v))
    const s = u.toString()
    return s ? `/sports/stadiums?${s}` : '/sports/stadiums'
  }
  const filtered = Boolean(
    compId || gender || season || from || to || county || ownership || authority || team,
  )
  const map = chosenMeta ? safeHttp(chosenMeta.mapUrl) : null
  const compText = (by: Record<string, number>) =>
    Object.entries(by)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([c, n]) => `${c} ${n}`)
      .join(', ')
  const attendanceText = (s: {
    avgAttendance: number | null
    avgPct: number | null
    attMatches: number
  }) =>
    s.avgAttendance != null
      ? `average attendance ${n0(s.avgAttendance)}${s.avgPct != null ? ` (${s.avgPct}% of capacity)` : ''}`
      : s.attMatches > 0
        ? `attendance shown once ${MIN_ATTENDANCE_MATCHES} finished home matches have it (${s.attMatches} so far)`
        : ''

  return (
    <div className="py-8 max-w-[1400px] mx-auto px-4 md:px-8">
      <h1 className="headline mb-3 border-b border-rule pb-4 text-5xl md:text-6xl text-text">
        Stadiums
      </h1>
      <p className="mb-2 max-w-2xl text-neutral-700 dark:text-neutral-300">
        How often each stadium has been used, who manages it, and how teams perform there. Pick a
        team to see every ground it has used, and how its results change between home, away and
        neutral venues.
      </p>
      <p className="mb-6">
        <Link href="/sports/pata-grao" className="kicker text-accent hover:underline">
          Find a pitch near you on Pata Grao →
        </Link>
      </p>
      <PageCharts page="stadiums" slot="top" className="mb-6" />

      <form
        action="/sports/stadiums"
        className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 bg-paper border border-rule p-4 rounded-sm shadow-sm"
      >
        {chosen && <input type="hidden" name="stadium" value={chosen.id} />}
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
        <select name="gender" defaultValue={gender ?? ''} className={sel} aria-label="Gender">
          <option value="">Men, women and mixed</option>
          {GENDERS.map((g) => (
            <option key={g.value} value={g.value}>
              {g.label}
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
        <select name="county" defaultValue={county ?? ''} className={sel} aria-label="County">
          <option value="">All counties</option>
          {counties.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <label className="text-sm font-mono text-neutral-500 uppercase tracking-wider">
          <span className="mb-1 block">From</span>
          <input type="date" name="from" defaultValue={from ?? ''} className={sel} />
        </label>
        <label className="text-sm font-mono text-neutral-500 uppercase tracking-wider">
          <span className="mb-1 block">To</span>
          <input type="date" name="to" defaultValue={to ?? ''} className={sel} />
        </label>
        <select
          name="ownership"
          defaultValue={ownership ?? ''}
          className={sel}
          aria-label="Public or private"
        >
          <option value="">Public and private</option>
          {OWNERSHIP.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          name="authority"
          defaultValue={authority ?? ''}
          className={sel}
          aria-label="Managing authority type"
        >
          <option value="">Any managing authority</option>
          {AUTHORITY_TYPES.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </select>
        <select name="team" defaultValue={team?.key ?? ''} className={sel} aria-label="Team">
          <option value="">Usage by team: pick a team</option>
          {teamList.map((t) => (
            <option key={t.key} value={t.key}>
              {t.name} ({t.matches})
            </option>
          ))}
        </select>
        <div className="flex items-center gap-4">
          <button className="font-mono text-xs uppercase bg-accent text-white px-5 py-2.5 rounded-sm hover:opacity-90 transition-opacity">
            Filter
          </button>
          {filtered && (
            <Link
              href="/sports/stadiums"
              className="font-mono text-xs uppercase underline text-neutral-500 hover:text-text"
            >
              Clear
            </Link>
          )}
        </div>
      </form>

      {totals.length === 0 ? (
        <p className="kicker">No played matches with a stadium match these filters.</p>
      ) : (
        <div className="space-y-8">
          <section className="bg-paper border border-rule rounded-sm overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-[13px] border-collapse whitespace-nowrap">
                <thead>
                  <tr className={tableHeaderRow}>
                    <th className="py-2 px-2 font-mono text-[10px] uppercase tracking-wider text-white/90 text-left">
                      Stadium
                    </th>
                    <th className="py-2 px-2 font-mono text-[10px] uppercase tracking-wider text-white/90 text-left">
                      County
                    </th>
                    <th className={th}>Capacity</th>
                    <th className="py-2 px-2 font-mono text-[10px] uppercase tracking-wider text-white/90 text-left">
                      Ownership
                    </th>
                    <th className="py-2 px-2 font-mono text-[10px] uppercase tracking-wider text-white/90 text-left">
                      Managed by
                    </th>
                    <th className={th}>Matches</th>
                    <th className={th}>Of which neutral</th>
                    <th className="py-2 px-2 font-mono text-[10px] uppercase tracking-wider text-white/90 text-left">
                      Most used by (home)
                    </th>
                    {SHOW_ATTENDANCE_PUBLICLY && (
                      <>
                        <th className={th}>Avg attendance (home matches)</th>
                        <th className={th}>Avg fill</th>
                      </>
                    )}
                    <th className="py-2 px-2 font-mono text-[10px] uppercase tracking-wider text-white/90 text-left">
                      Last used
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {totals.map((s) => (
                    <tr
                      key={s.id}
                      className="border-b border-rule hover:bg-neutral-50 dark:hover:bg-neutral-900"
                    >
                      <td className="py-2 px-2 font-bold text-text whitespace-nowrap">
                        <Link
                          href={link({ stadium: String(s.id) })}
                          className="text-accent hover:underline"
                        >
                          {s.name}
                        </Link>
                      </td>
                      <td className="py-2 px-2 text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                        {cty(s.county) || '-'}
                      </td>
                      <td className={td}>{s.capacity ? n0(s.capacity) : '-'}</td>
                      <td className="py-2 px-2 text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                        {labelOf(OWNERSHIP, s.ownership) || '-'}
                      </td>
                      <td className="py-2 px-2 text-neutral-500 text-[11px] whitespace-nowrap">
                        {[labelOf(AUTHORITY_TYPES, s.authorityType), s.authority]
                          .filter(Boolean)
                          .join(' · ') || '-'}
                      </td>
                      <td className={td}>{s.matches}</td>
                      <td className={td}>{s.neutral}</td>
                      <td className="py-2 px-2 text-neutral-700 dark:text-neutral-300 whitespace-nowrap">
                        {s.topTeam ? `${s.topTeam} (${s.topCount})` : '-'}
                      </td>
                      {SHOW_ATTENDANCE_PUBLICLY && (
                        <>
                          <td className={td}>
                            {s.avgAttendance != null ? n0(s.avgAttendance) : '-'}
                          </td>
                          <td className={td}>{s.avgPct != null ? `${s.avgPct}%` : '-'}</td>
                        </>
                      )}
                      <td className="py-2 px-2 font-mono text-[11px] text-neutral-500 whitespace-nowrap">
                        {s.last || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <BarList
            title={`Matches played per stadium${totals.length > 20 ? ' (top 20)' : ''}`}
            rows={totals
              .slice(0, 20)
              .map((s) => ({
                label: s.name,
                value: s.matches,
                note: [
                  cty(s.county) || 'County not set',
                  labelOf(OWNERSHIP, s.ownership),
                  s.neutral ? `${s.neutral} neutral` : '',
                ]
                  .filter(Boolean)
                  .join(' · '),
              }))}
          />
          <BarList
            title="Matches by managing authority"
            rows={authorityRows.map((a) => ({
              label: a.name,
              value: a.matches,
              note: `${a.stadiums} stadium${a.stadiums === 1 ? '' : 's'}`,
            }))}
          />

          {chosen && (
            <section className="mt-8 border-t-2 border-rule pt-6">
              <h2 className="headline mb-2 text-3xl text-text">{chosen.name}</h2>
              <p className="kicker mb-6 text-neutral-500">
                {[chosen.location, cty(chosen.county)].filter(Boolean).join(', ')} ·{' '}
                {chosen.matches} match{chosen.matches === 1 ? '' : 'es'}
                {chosen.neutral ? ` (${chosen.neutral} neutral)` : ''}
                {chosen.capacity ? ` · capacity ${n0(chosen.capacity)}` : ''}
                {labelOf(OWNERSHIP, chosen.ownership)
                  ? ` · ${labelOf(OWNERSHIP, chosen.ownership)}`
                  : ''}
                {[labelOf(AUTHORITY_TYPES, chosen.authorityType), chosen.authority].filter(Boolean)
                  .length > 0
                  ? ` · ${[labelOf(AUTHORITY_TYPES, chosen.authorityType), chosen.authority].filter(Boolean).join(', ')}`
                  : ''}
                {SHOW_ATTENDANCE_PUBLICLY && attendanceText(chosen)
                  ? ` · ${attendanceText(chosen)}`
                  : ''}
                {map && (
                  <>
                    {' · '}
                    <a
                      href={map}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline text-accent"
                    >
                      Map
                    </a>
                  </>
                )}
                {' · '}
                <Link
                  href={`/sports/pata-grao?q=${encodeURIComponent(chosen.name)}`}
                  className="underline text-accent"
                >
                  Pata Grao
                </Link>
              </p>

              <h3 className="kicker mb-3">Home teams (neutral matches are not home use)</h3>
              {homeTeamsAt(rows, chosen.id).length === 0 ? (
                <p className="kicker mb-6 text-neutral-500">
                  Only neutral-venue matches have been played here, so it has no home team yet.
                </p>
              ) : (
                <div className="mb-8 overflow-x-auto bg-paper border border-rule rounded-sm shadow-sm">
                  <table className="w-full text-[13px] border-collapse whitespace-nowrap">
                    <thead>
                      <tr className={tableHeaderRow}>
                        <th className="py-2 px-2 font-mono text-[10px] uppercase tracking-wider text-white/90 text-left">
                          Home team
                        </th>
                        <th className={th}>Home matches here</th>
                        <th className="py-2 px-2 font-mono text-[10px] uppercase tracking-wider text-white/90 text-left">
                          Last used
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {homeTeamsAt(rows, chosen.id).map((t) => (
                        <tr
                          key={t.key}
                          className="border-b border-rule hover:bg-neutral-50 dark:hover:bg-neutral-900"
                        >
                          <td className="py-2 px-2 font-bold text-text">
                            <Link
                              href={link({ team: t.key })}
                              className="text-accent hover:underline"
                            >
                              {t.name}
                            </Link>
                          </td>
                          <td className={td}>{t.matches}</td>
                          <td className="py-2 px-2 font-mono text-[11px] text-neutral-500">
                            {t.last || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <h3 className="kicker mb-3">How teams perform at this ground</h3>
              <div className="mb-8 overflow-x-auto bg-paper border border-rule rounded-sm shadow-sm">
                <table className="w-full text-[13px] border-collapse whitespace-nowrap">
                  <thead>
                    <tr className={tableHeaderRow}>
                      <th className="py-2 px-2 font-mono text-[10px] uppercase tracking-wider text-white/90 text-left">
                        Team
                      </th>
                      <th className={th}>Used</th>
                      <th className={th}>Home W-D-L (PPG)</th>
                      <th className={th}>Away W-D-L (PPG)</th>
                      <th className={th}>Neutral W-D-L (PPG)</th>
                      <th className={th}>Played</th>
                      <th className={th}>Goals for-against</th>
                      <th className={th}>Pts</th>
                      <th className={th}>PPG</th>
                      <th className={th}>Win %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {atGround.map((t) => (
                      <tr
                        key={t.key}
                        className="border-b border-rule hover:bg-neutral-50 dark:hover:bg-neutral-900"
                      >
                        <td className="py-2 px-2 font-bold text-text">
                          <Link
                            href={link({ team: t.key })}
                            className="text-accent hover:underline"
                          >
                            {t.name}
                          </Link>
                        </td>
                        <td className={td}>{t.all.used}</td>
                        <td className={td}>{wdl(t.home)}</td>
                        <td className={td}>{wdl(t.away)}</td>
                        <td className={td}>{wdl(t.neutral)}</td>
                        <td className={td}>
                          {t.all.p}
                          {t.all.small && t.all.p > 0 ? '*' : ''}
                        </td>
                        <td className={td}>{t.all.p ? `${t.all.gf}-${t.all.ga}` : '-'}</td>
                        <td className={td}>{t.all.p ? t.all.pts : '-'}</td>
                        <td className={td}>{t.all.ppg ?? '-'}</td>
                        <td className={td}>{t.all.winPct == null ? '-' : `${t.all.winPct}%`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <BarList
                title="Matches here per month"
                rows={monthlyUse(rows, chosen.id).map((m) => ({
                  label: m.month,
                  value: m.matches,
                }))}
              />
            </section>
          )}

          {unused && (
            <section className="mt-8 border-t-2 border-rule pt-6">
              <h2 className="headline mb-2 text-3xl text-text">{unused.name}</h2>
              <p className="kicker text-neutral-500">
                No played matches at this stadium match the filters above.
              </p>
            </section>
          )}

          <section id="team-usage" className="mt-8 border-t-2 border-rule pt-6">
            <h2 className="headline mb-2 text-3xl text-text">Usage by team</h2>
            {!team ? (
              <p className="kicker text-neutral-500">
                Pick a team in the filter above to see every ground it has used, how it performs on
                each pitch, and how its results change between home, away and neutral venues.
              </p>
            ) : (
              <div className="space-y-6">
                <p className="kicker text-neutral-500">
                  {team.name} · {teamTotal} match{teamTotal === 1 ? '' : 'es'} on {grounds.length}{' '}
                  ground{grounds.length === 1 ? '' : 's'}: {teamHome} home, {teamAway} away,{' '}
                  {teamNeutral} neutral
                  {teamComps.length > 1 ? ` · ${teamComps.length} competitions` : ''}
                  {compId || gender || season || from || to || county || ownership || authority
                    ? '. The filters above apply: clear them to see all competitions and seasons.'
                    : ''}
                </p>
                <RoleTable title={`${team.name}: home, away and neutral compared`} list={teamAll} />
                {chosen && (
                  <RoleTable title={`${team.name} at ${chosen.name} only`} list={teamAtChosen} />
                )}
                <BarList
                  title="Matches per ground (home, away and neutral)"
                  rows={grounds.map((g) => ({
                    label: g.name,
                    value: g.matches,
                    note: `${g.home} home, ${g.away} away, ${g.neutral} neutral · ${cty(g.county) || 'County not set'} · ${compText(g.byComp)}`,
                  }))}
                />
                <h3 className="kicker mb-3 mt-8">How {team.name} performs on each pitch</h3>
                <div className="mb-8 overflow-x-auto bg-paper border border-rule rounded-sm shadow-sm">
                  <table className="w-full text-[13px] border-collapse whitespace-nowrap">
                    <thead>
                      <tr className={tableHeaderRow}>
                        <th className="py-2 px-2 font-mono text-[10px] uppercase tracking-wider text-white/90 text-left">
                          Ground
                        </th>
                        <th className="py-2 px-2 font-mono text-[10px] uppercase tracking-wider text-white/90 text-left">
                          County
                        </th>
                        <th className={th}>Used</th>
                        <th className={th}>Home W-D-L (PPG)</th>
                        <th className={th}>Away W-D-L (PPG)</th>
                        <th className={th}>Neutral W-D-L (PPG)</th>
                        <th className={th}>Played</th>
                        <th className={th}>Goals for-against</th>
                        <th className={th}>Pts</th>
                        <th className={th}>PPG</th>
                        <th className={th}>Win %</th>
                        <th className="py-2 px-2 font-mono text-[10px] uppercase tracking-wider text-white/90 text-left">
                          Last used
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {groundPerf.map((g) => (
                        <tr
                          key={g.id}
                          className="border-b border-rule hover:bg-neutral-50 dark:hover:bg-neutral-900"
                        >
                          <td className="py-2 px-2 font-bold text-text">
                            <Link
                              href={link({ stadium: String(g.id) })}
                              className="text-accent hover:underline"
                            >
                              {g.name}
                            </Link>
                          </td>
                          <td className="py-2 px-2 text-neutral-700 dark:text-neutral-300">
                            {cty(g.county) || '-'}
                          </td>
                          <td className={td}>{g.all.used}</td>
                          <td className={td}>{wdl(g.home)}</td>
                          <td className={td}>{wdl(g.away)}</td>
                          <td className={td}>{wdl(g.neutral)}</td>
                          <td className={td}>
                            {g.all.p}
                            {g.all.small && g.all.p > 0 ? '*' : ''}
                          </td>
                          <td className={td}>{g.all.p ? `${g.all.gf}-${g.all.ga}` : '-'}</td>
                          <td className={td}>{g.all.p ? g.all.pts : '-'}</td>
                          <td className={td}>{g.all.ppg ?? '-'}</td>
                          <td className={td}>{g.all.winPct == null ? '-' : `${g.all.winPct}%`}</td>
                          <td className="py-2 px-2 font-mono text-[11px] text-neutral-500">
                            {g.last || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <BarList
                  title={`Points per game by ground (${team.name})`}
                  rows={groundPerf
                    .filter((g) => g.all.p > 0)
                    .sort(
                      (a, b) => (b.all.ppg ?? 0) - (a.all.ppg ?? 0) || a.name.localeCompare(b.name),
                    )
                    .map((g) => ({
                      label: g.name,
                      value: g.all.ppg ?? 0,
                      note: `${g.all.p} played${g.all.small ? ' (small sample)' : ''} · ${wdl(g.all)}`,
                    }))}
                />
                <BarList
                  title="Matches per competition"
                  rows={teamComps.map((c) => ({ label: c.name, value: c.matches }))}
                />
              </div>
            )}
          </section>
        </div>
      )}
      <p className="kicker mt-8 text-neutral-500">
        Matches counts every finished or live match saved with a stadium, in any role, neutral
        matches included, plus old gate reports with no match. Scheduled and postponed matches are
        not counted. A match played at a neutral venue counts as use of the stadium and of both
        teams' grounds, but never makes a team the stadium's home team, and its crowd is not part of
        the stadium's attendance. Attendance averages need {MIN_ATTENDANCE_MATCHES} finished home
        matches with attendance entered. Records use finished matches with both scores entered and
        the competition's own points for a win and a draw. W-D-L is wins-draws-losses, PPG is points
        per game, and * marks fewer than {MIN_SAMPLE} played matches, which is too small a sample to
        read much into. Stadiums whose ownership has not been set yet are left out when you filter
        by ownership or managing authority.
      </p>
      <PageCharts page="stadiums" slot="middle" className="mt-8" />
      <PageCharts page="stadiums" slot="bottom" className="mt-8" />
    </div>
  )
}
