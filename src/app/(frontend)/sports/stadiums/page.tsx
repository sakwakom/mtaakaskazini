/**
 * sports/stadiums/page.tsx
 * /sports/stadiums: how often each stadium has been used, from matches played (finished or live)
 * that were saved with a stadium, plus old gate reports that have no match. Filters: competition,
 * competition gender, season, county, ownership (public or private), managing authority type and
 * team. A table and a chart show matches per stadium with its ownership and managing authority,
 * and a chart groups usage by managing authority. Choosing a stadium (?stadium=ID) adds the home
 * teams that used it and a month-by-month chart. Choosing a team (?team=name) adds the "usage by
 * team" section: every ground that team has used as home, how often, and in which competitions,
 * since Kenyan teams change grounds across leagues and cups. The number of home teams per
 * stadium is kept on the admin side and is not shown here. Scheduled and postponed matches are
 * not counted.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import type { Where } from 'payload'
import { BarList } from '@/components/BarList'
import { getPayloadClient } from '@/lib/articles'
import { matchCounty } from '@/lib/counties'
import { safeHttp } from '@/lib/events'
import { pageMeta } from '@/lib/seo'
import { AUTHORITY_TYPES, OWNERSHIP, labelOf } from '@/lib/stadiumLists'
import {
  groundsOf,
  homeTeamsAt,
  monthlyUse,
  stadiumTotals,
  teamCompetitions,
  teamOptions,
  usageRows,
} from '@/lib/stadiumUsage'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Stadiums',
  description:
    'How often each stadium is used, who manages it, and which grounds each team uses at home.',
  path: '/sports/stadiums',
})

const sel = 'w-full border border-ink p-2 text-sm'
const PLAYED = ['finished', 'live', 'halftime']
const GENDERS = [
  { label: 'Men', value: 'men' },
  { label: 'Women', value: 'women' },
  { label: 'Mixed', value: 'mixed' },
]
const th = 'py-2 pr-3 text-right'
const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 1000) / 10}%` : '-')
// "Nairobi County" and "Nairobi" count as the same county
const cty = (c: string) => matchCounty(c) ?? String(c ?? '').trim()

export default async function StadiumsPage({
  searchParams,
}: {
  searchParams: Promise<{
    competition?: string
    gender?: string
    season?: string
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
      select: { stadium: true, homeTeam: true, home: true, kickoff: true, competition: true },
      limit: 5000,
      pagination: false,
      depth: 1,
      joins: false,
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
      },
      limit: 5000,
      pagination: false,
      depth: 1,
      joins: false,
    }),
  ])

  const all = usageRows(matchesRes.docs as any[], reportsRes.docs as any[])
  const seasons = [...new Set(all.map((r) => r.season))].sort().reverse()
  const season = sp.season && seasons.includes(sp.season) ? sp.season : undefined
  const bySeason = season ? all.filter((r) => r.season === season) : all
  const counties = [...new Set(bySeason.map((r) => cty(r.county)).filter(Boolean))].sort()
  const county = sp.county && counties.includes(sp.county) ? sp.county : undefined
  const ownership = OWNERSHIP.find((o) => o.value === sp.ownership)?.value
  const authority = AUTHORITY_TYPES.find((a) => a.value === sp.authority)?.value
  const rows = bySeason.filter(
    (r) =>
      (!county || cty(r.county) === county) &&
      (!ownership || r.ownership === ownership) &&
      (!authority || r.authorityType === authority),
  )

  const totals = stadiumTotals(rows)
  const stadiumId = Number(sp.stadium) || undefined
  const chosen = totals.find((s) => s.id === stadiumId)
  const chosenMeta = chosen ? rows.find((r) => r.stadiumId === chosen.id) : undefined
  // a stadium opened from Pata Grao that has no played matches yet
  const unused =
    stadiumId && !chosen
      ? ((await payload
          .findByID({ collection: 'stadiums', id: stadiumId, depth: 0, joins: false })
          .catch(() => null)) as any)
      : null

  const teamList = teamOptions(rows)
  const team = teamList.find((t) => t.key === sp.team)
  const grounds = team ? groundsOf(rows, team.key) : []
  const teamComps = team ? teamCompetitions(rows, team.key) : []
  const teamTotal = grounds.reduce((n, g) => n + g.matches, 0)

  // matches grouped by who manages the ground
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
      county,
      ownership,
      authority,
      team: team?.key,
      ...p,
    }).forEach(([k, v]) => v && u.set(k, v))
    const s = u.toString()
    return s ? `/sports/stadiums?${s}` : '/sports/stadiums'
  }
  const filtered = Boolean(compId || gender || season || county || ownership || authority || team)
  const map = chosenMeta ? safeHttp(chosenMeta.mapUrl) : null
  const compText = (by: Record<string, number>) =>
    Object.entries(by)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([c, n]) => `${c} ${n}`)
      .join(', ')

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">Stadiums</h1>
      <p className="mb-2 max-w-2xl text-neutral-700">
        How often each stadium has been used, and who manages it. Teams change grounds through a
        season and across competitions, so pick a team to see every ground it has used as home.
      </p>
      <p className="mb-4">
        <Link href="/sports/pata-grao" className="kicker underline">
          Find a pitch near you on Pata Grao →
        </Link>
      </p>

      <form action="/sports/stadiums" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
          {filtered && (
            <Link href="/sports/stadiums" className="kicker underline">
              Clear
            </Link>
          )}
        </div>
      </form>

      {totals.length === 0 ? (
        <p className="kicker">No played matches with a stadium match these filters.</p>
      ) : (
        <>
          <section className="mb-8 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink text-left">
                  <th className="py-2 pr-3">Stadium</th>
                  <th className="py-2 pr-3">County</th>
                  <th className="py-2 pr-3">Ownership</th>
                  <th className="py-2 pr-3">Managed by</th>
                  <th className={th}>Matches</th>
                  <th className="py-2 pr-3">Most used by</th>
                  <th className="py-2 pr-3">Last used</th>
                </tr>
              </thead>
              <tbody>
                {totals.map((s) => (
                  <tr key={s.id} className="border-b border-rule">
                    <td className="py-2 pr-3 font-bold">
                      <Link href={link({ stadium: String(s.id) })} className="underline">
                        {s.name}
                      </Link>
                    </td>
                    <td className="py-2 pr-3">{cty(s.county) || '-'}</td>
                    <td className="py-2 pr-3">{labelOf(OWNERSHIP, s.ownership) || '-'}</td>
                    <td className="py-2 pr-3">
                      {[labelOf(AUTHORITY_TYPES, s.authorityType), s.authority]
                        .filter(Boolean)
                        .join(' · ') || '-'}
                    </td>
                    <td className="py-2 pr-3 text-right">{s.matches}</td>
                    <td className="py-2 pr-3">
                      {s.topTeam ? `${s.topTeam} (${s.topCount})` : '-'}
                    </td>
                    <td className="py-2 pr-3">{s.last || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <BarList
            title={`Matches played per stadium${totals.length > 20 ? ' (top 20)' : ''}`}
            rows={totals.slice(0, 20).map((s) => ({
              label: s.name,
              value: s.matches,
              note: [cty(s.county) || 'County not set', labelOf(OWNERSHIP, s.ownership)]
                .filter(Boolean)
                .join(' · '),
            }))}
          />

          <div className="mt-8">
            <BarList
              title="Matches by managing authority"
              rows={authorityRows.map((a) => ({
                label: a.name,
                value: a.matches,
                note: `${a.stadiums} stadium${a.stadiums === 1 ? '' : 's'}`,
              }))}
            />
          </div>

          {chosen && (
            <section className="mt-8 border-t-4 border-ink pt-4">
              <h2 className="headline mb-1 text-3xl">{chosen.name}</h2>
              <p className="kicker mb-4 text-neutral-500">
                {[chosen.location, cty(chosen.county)].filter(Boolean).join(', ')} ·{' '}
                {chosen.matches} match{chosen.matches === 1 ? '' : 'es'}
                {labelOf(OWNERSHIP, chosen.ownership)
                  ? ` · ${labelOf(OWNERSHIP, chosen.ownership)}`
                  : ''}
                {[labelOf(AUTHORITY_TYPES, chosen.authorityType), chosen.authority].filter(Boolean)
                  .length > 0
                  ? ` · ${[labelOf(AUTHORITY_TYPES, chosen.authorityType), chosen.authority].filter(Boolean).join(', ')}`
                  : ''}
                {map && (
                  <>
                    {' · '}
                    <a href={map} target="_blank" rel="noopener noreferrer" className="underline">
                      Map
                    </a>
                  </>
                )}
                {' · '}
                <Link
                  href={`/sports/pata-grao?q=${encodeURIComponent(chosen.name)}`}
                  className="underline"
                >
                  Pata Grao
                </Link>
              </p>

              <div className="mb-6 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-ink text-left">
                      <th className="py-2 pr-3">Home team</th>
                      <th className={th}>Matches here</th>
                      <th className="py-2 pr-3">Last used</th>
                    </tr>
                  </thead>
                  <tbody>
                    {homeTeamsAt(rows, chosen.id).map((t) => (
                      <tr key={t.key} className="border-b border-rule">
                        <td className="py-2 pr-3 font-bold">
                          <Link
                            href={link({ team: t.key, stadium: undefined })}
                            className="underline"
                          >
                            {t.name}
                          </Link>
                        </td>
                        <td className="py-2 pr-3 text-right">{t.matches}</td>
                        <td className="py-2 pr-3">{t.last || '-'}</td>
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
            <section className="mt-8 border-t-4 border-ink pt-4">
              <h2 className="headline mb-1 text-3xl">{unused.name}</h2>
              <p className="kicker text-neutral-500">
                No played matches at this stadium match the filters above.
              </p>
            </section>
          )}

          <section className="mt-8 border-t-4 border-ink pt-4">
            <h2 className="headline mb-1 text-3xl">Usage by team</h2>
            {!team ? (
              <p className="kicker text-neutral-500">
                Pick a team in the filter above to see every ground it has used as home, and in
                which competitions.
              </p>
            ) : (
              <>
                <p className="kicker mb-4 text-neutral-500">
                  {team.name} · {teamTotal} home match{teamTotal === 1 ? '' : 'es'} on{' '}
                  {grounds.length} ground{grounds.length === 1 ? '' : 's'}
                  {teamComps.length > 1 ? ` across ${teamComps.length} competitions` : ''}
                  {compId || gender || season || county || ownership || authority
                    ? '. The filters above apply: clear them to see all competitions and seasons.'
                    : ''}
                </p>

                <BarList
                  title="Home matches per ground"
                  rows={grounds.map((g) => ({
                    label: g.name,
                    value: g.matches,
                    note: `${cty(g.county) || 'County not set'} · ${compText(g.byComp)}`,
                  }))}
                />

                <div className="my-6 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-ink text-left">
                        <th className="py-2 pr-3">Ground</th>
                        <th className="py-2 pr-3">County</th>
                        <th className={th}>Home matches</th>
                        <th className={th}>Share</th>
                        <th className="py-2 pr-3">Competitions</th>
                        <th className="py-2 pr-3">Last used</th>
                      </tr>
                    </thead>
                    <tbody>
                      {grounds.map((g) => (
                        <tr key={g.id} className="border-b border-rule">
                          <td className="py-2 pr-3 font-bold">
                            <Link href={link({ stadium: String(g.id) })} className="underline">
                              {g.name}
                            </Link>
                          </td>
                          <td className="py-2 pr-3">{cty(g.county) || '-'}</td>
                          <td className="py-2 pr-3 text-right">{g.matches}</td>
                          <td className="py-2 pr-3 text-right">{pct(g.matches, teamTotal)}</td>
                          <td className="py-2 pr-3">{compText(g.byComp)}</td>
                          <td className="py-2 pr-3">{g.last || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <BarList
                  title="Home matches per competition"
                  rows={teamComps.map((c) => ({ label: c.name, value: c.matches }))}
                />
              </>
            )}
          </section>
        </>
      )}
      <p className="kicker mt-6 text-neutral-500">
        Counts finished and live matches saved with a stadium, plus old gate reports with no match.
        Scheduled and postponed matches are not counted. The home team is the first team on the
        fixture. Stadiums whose ownership has not been set yet are left out when you filter by
        ownership or managing authority.
      </p>
    </div>
  )
}
