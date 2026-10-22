/**
 * sports/stadiums/page.tsx
 * /sports/stadiums: how often each stadium has been used, from matches played (finished or live)
 * that were saved with a stadium, plus old gate reports that have no match. Filters: competition,
 * competition gender (men, women, mixed), season and county. A table and a chart show matches per
 * stadium and its home teams. Choosing a stadium (?stadium=ID) adds its home teams and a
 * month-by-month usage chart. Choosing a team (?team=ID) shows the grounds that team has used as
 * home, since Kenyan teams change grounds. Scheduled and postponed matches are not counted.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import type { Where } from 'payload'
import { BarList } from '@/components/BarList'
import { getPayloadClient } from '@/lib/articles'
import { safeHttp } from '@/lib/events'
import { groundsOf, homeTeamsAt, monthlyUse, stadiumTotals, usageRows } from '@/lib/stadiumUsage'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Stadiums',
  description:
    'How often each stadium is used, which teams play there at home, and the grounds teams use.',
  path: '/sports/stadiums',
})

const sel = 'w-full border border-ink p-2 text-sm'
const PLAYED = ['finished', 'live', 'halftime']
const GENDERS = [
  { label: 'Men', value: 'men' },
  { label: 'Women', value: 'women' },
  { label: 'Mixed', value: 'mixed' },
]

export default async function StadiumsPage({
  searchParams,
}: {
  searchParams: Promise<{
    competition?: string
    gender?: string
    season?: string
    county?: string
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
    }),
  ])

  const all = usageRows(matchesRes.docs as any[], reportsRes.docs as any[])
  const seasons = [...new Set(all.map((r) => r.season))].sort().reverse()
  const season = sp.season && seasons.includes(sp.season) ? sp.season : undefined
  const bySeason = season ? all.filter((r) => r.season === season) : all
  const counties = [...new Set(bySeason.map((r) => r.county).filter(Boolean))].sort()
  const county = sp.county && counties.includes(sp.county) ? sp.county : undefined
  const rows = county ? bySeason.filter((r) => r.county === county) : bySeason

  const totals = stadiumTotals(rows)
  const stadiumId = Number(sp.stadium) || undefined
  const chosen = totals.find((s) => s.id === stadiumId)
  const chosenMeta = chosen ? rows.find((r) => r.stadiumId === chosen.id) : undefined
  const teamId = Number(sp.team) || undefined
  const teamRow = teamId ? rows.find((r) => r.homeId === teamId) : undefined
  const grounds = teamRow ? groundsOf(rows, teamRow.homeKey) : []

  const link = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({
      competition: compId ? String(compId) : undefined,
      gender,
      season,
      county,
      ...p,
    }).forEach(([k, v]) => v && u.set(k, v))
    const s = u.toString()
    return s ? `/sports/stadiums?${s}` : '/sports/stadiums'
  }

  const map = chosenMeta ? safeHttp(chosenMeta.mapUrl) : null

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">Stadiums</h1>
      <p className="mb-4 max-w-2xl text-neutral-700">
        How often each stadium has been used, and which teams play there at home. Teams change
        grounds through a season, so pick a team to see every ground it has used.
      </p>

      <form action="/sports/stadiums" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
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
        <div className="flex items-center gap-4">
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
          <Link href="/sports/stadiums" className="kicker underline">
            Clear
          </Link>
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
                  <th className="py-2 pr-3 text-right">Matches</th>
                  <th className="py-2 pr-3 text-right">Home teams</th>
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
                    <td className="py-2 pr-3">{s.county || '-'}</td>
                    <td className="py-2 pr-3 text-right">{s.matches}</td>
                    <td className="py-2 pr-3 text-right">{s.teams}</td>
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
              note: `${s.county || 'County not set'} · ${s.teams} home team${s.teams === 1 ? '' : 's'}`,
            }))}
          />

          {chosen && (
            <section className="mt-8 border-t-4 border-ink pt-4">
              <h2 className="headline mb-1 text-3xl">{chosen.name}</h2>
              <p className="kicker mb-4 text-neutral-500">
                {[chosen.location, chosen.county].filter(Boolean).join(', ')} · {chosen.matches}{' '}
                match{chosen.matches === 1 ? '' : 'es'} · {chosen.teams} home team
                {chosen.teams === 1 ? '' : 's'}
                {map && (
                  <>
                    {' · '}
                    <a href={map} target="_blank" rel="noopener noreferrer" className="underline">
                      Map
                    </a>
                  </>
                )}
              </p>

              <div className="mb-6 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-ink text-left">
                      <th className="py-2 pr-3">Home team</th>
                      <th className="py-2 pr-3 text-right">Matches here</th>
                      <th className="py-2 pr-3">Last used</th>
                    </tr>
                  </thead>
                  <tbody>
                    {homeTeamsAt(rows, chosen.id).map((t) => (
                      <tr key={t.key} className="border-b border-rule">
                        <td className="py-2 pr-3 font-bold">
                          {t.id ? (
                            <Link
                              href={link({ team: String(t.id), stadium: undefined })}
                              className="underline"
                            >
                              {t.name}
                            </Link>
                          ) : (
                            t.name
                          )}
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

          {teamRow && (
            <section className="mt-8 border-t-4 border-ink pt-4">
              <h2 className="headline mb-1 text-3xl">{teamRow.home}</h2>
              <p className="kicker mb-4 text-neutral-500">
                {grounds.length} ground{grounds.length === 1 ? '' : 's'} used as home ·{' '}
                {grounds.reduce((n, g) => n + g.matches, 0)} home matches
              </p>
              <BarList
                title="Home matches per ground"
                rows={grounds.map((g) => ({
                  label: g.name,
                  value: g.matches,
                  note: `${g.county || 'County not set'} · last used ${g.last}`,
                }))}
              />
            </section>
          )}
        </>
      )}
      <p className="kicker mt-6 text-neutral-500">
        Counts finished and live matches saved with a stadium, plus old gate reports with no match.
        Scheduled and postponed matches are not counted. The home team is the first team on the
        fixture.
      </p>
    </div>
  )
}
