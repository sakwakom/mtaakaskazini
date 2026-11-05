/**
 * sports/venue-spend/page.tsx
 * /sports/venue-spend: the MINIMUM a team spends on hiring venues. The home team of a finished,
 * non-neutral match is counted as paying the stadium's hire cost for it (security, generator,
 * ambulance and other provisions are not in the data, so every figure is a minimum). Filters:
 * competition, competition gender, season, a date range and one or more teams to compare (up to
 * 8). Shows spend per team in each competition and across all competitions, and a comparison of
 * the chosen teams per competition. A second chart compares spend with gate collection: a team
 * appears once it has 5 home matches that have both figures, and only totals over those matches
 * are shown, never one match's figure. See lib/venueSpend.ts for the exact rules.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import type { Where } from 'payload'
import { BarList } from '@/components/BarList'
import { getPayloadClient } from '@/lib/articles'
import { kesText } from '@/lib/money'
import { pageMeta } from '@/lib/seo'
import {
  MIN_GATE_MATCHES,
  SHOW_GATE_PUBLICLY,
  byTeam,
  compare,
  dataNotes,
  gateVsSpend,
  rowsOf,
} from '@/lib/venueSpend'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Venue spend',
  description:
    'The minimum teams spend on hiring venues, per competition and in total, compared with gate collection.',
  path: '/sports/venue-spend',
})

const sel = 'w-full border border-ink p-2 text-sm'
const th = 'py-2 pr-3 text-right'
const td = 'py-2 pr-3 text-right'
const DAY = /^\d{4}-\d{2}-\d{2}$/
const MAX_TEAMS = 8
const GENDERS = [
  { label: 'Men', value: 'men' },
  { label: 'Women', value: 'women' },
  { label: 'Mixed', value: 'mixed' },
]

export default async function VenueSpendPage({
  searchParams,
}: {
  searchParams: Promise<{
    competition?: string
    gender?: string
    season?: string
    from?: string
    to?: string
    team?: string | string[]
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
  const scopeIds = compId
    ? [compId]
    : gender
      ? comps.filter((c) => c.gender === gender).map((c) => c.id)
      : null
  const scope: Where[] = scopeIds
    ? [{ competition: { in: scopeIds.length ? scopeIds : [-1] } }]
    : []

  const res = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { status: { equals: 'finished' } },
        { stadium: { exists: true } },
        { hidden: { not_equals: true } },
        ...scope,
      ],
    },
    select: {
      stadium: true,
      homeTeam: true,
      home: true,
      kickoff: true,
      competition: true,
      isNeutral: true,
      status: true,
      venueHireCost: true,
      freeVenueUse: true,
      freeEntry: true,
      gateCollection: true,
    },
    limit: 10000,
    pagination: false,
    depth: 1,
  })

  const built = rowsOf(res.docs as any[])
  const seasons = [...new Set(built.rows.map((r) => r.season))].sort().reverse()
  const season = sp.season && seasons.includes(sp.season) ? sp.season : undefined
  const rows = built.rows.filter(
    (r) => (!season || r.season === season) && (!from || r.date >= from) && (!to || r.date <= to),
  )

  const teams = byTeam(rows)
  const picked = (Array.isArray(sp.team) ? sp.team : sp.team ? [sp.team] : [])
    .filter((k, i, a) => a.indexOf(k) === i && teams.some((t) => t.key === k))
    .slice(0, MAX_TEAMS)
  const cmp = compare(teams, picked)
  const gate = SHOW_GATE_PUBLICLY ? gateVsSpend(rows) : []
  const notes = dataNotes(rows)
  const totalSpend = teams.reduce((n, t) => n + t.spend, 0)

  const filtered = Boolean(compId || gender || season || from || to || picked.length)
  const teamLink = (key: string) => {
    const u = new URLSearchParams()
    if (compId) u.set('competition', String(compId))
    if (gender) u.set('gender', gender)
    if (season) u.set('season', season)
    if (from) u.set('from', from)
    if (to) u.set('to', to)
    const next = picked.includes(key) ? picked.filter((k) => k !== key) : [...picked, key]
    next.slice(0, MAX_TEAMS).forEach((k) => u.append('team', k))
    const s = u.toString()
    return s ? `/sports/venue-spend?${s}` : '/sports/venue-spend'
  }

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">Venue spend</h1>
      <p className="mb-4 max-w-2xl text-neutral-700">
        The <strong>minimum</strong> teams spend on hiring venues for their home matches. Security,
        generator, ambulance and other provisions cost more but are not in our data, so every figure
        here is a floor, not the full bill.
      </p>

      <form action="/sports/venue-spend" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
        <div className="hidden lg:block" />
        <label className="text-sm">
          <span className="kicker mb-1 block">From</span>
          <input type="date" name="from" defaultValue={from ?? ''} className={sel} />
        </label>
        <label className="text-sm">
          <span className="kicker mb-1 block">To</span>
          <input type="date" name="to" defaultValue={to ?? ''} className={sel} />
        </label>
        <label className="text-sm sm:col-span-2 lg:col-span-2">
          <span className="kicker mb-1 block">
            Compare teams (hold Ctrl or Cmd to pick up to {MAX_TEAMS})
          </span>
          <select
            name="team"
            multiple
            size={Math.min(6, Math.max(3, teams.length))}
            defaultValue={picked}
            className={sel}
            aria-label="Teams to compare"
          >
            {teams.map((t) => (
              <option key={t.key} value={t.key}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-4">
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
          {filtered && (
            <Link href="/sports/venue-spend" className="kicker underline">
              Clear
            </Link>
          )}
        </div>
      </form>

      {rows.length === 0 ? (
        <p className="kicker">No finished home matches with a stadium match these filters.</p>
      ) : (
        <>
          <p className="kicker mb-4 text-neutral-500">
            {rows.length} home match{rows.length === 1 ? '' : 'es'} · {teams.length} team
            {teams.length === 1 ? '' : 's'} · minimum spend {kesText(totalSpend)}
            {notes.unknown > 0
              ? ` · ${notes.unknown} match${notes.unknown === 1 ? ' has' : 'es have'} no known hire cost and ${notes.unknown === 1 ? 'is' : 'are'} left out`
              : ''}
            {notes.estimated > 0
              ? ` · ${notes.estimated} older match${notes.estimated === 1 ? ' uses' : 'es use'} the stadium's current rate`
              : ''}
            {built.neutral > 0
              ? ` · ${built.neutral} neutral-venue match${built.neutral === 1 ? ' is' : 'es are'} not charged to any team`
              : ''}
          </p>

          <section className="mb-8">
            <BarList
              title={`Minimum venue spend per team, all competitions${teams.length > 20 ? ' (top 20)' : ''}`}
              rows={teams.slice(0, 20).map((t) => ({
                label: t.name,
                value: t.spend,
                note: `${t.matches} home match${t.matches === 1 ? '' : 'es'}${t.avg !== null ? ` · average ${kesText(t.avg)}` : ''}${t.unknown ? ` · ${t.unknown} with no known cost` : ''}`,
              }))}
              unit=" KES"
            />
          </section>

          <section className="mb-8 overflow-x-auto">
            <h2 className="kicker mb-2">Spend per team, per competition</h2>
            <p className="kicker mb-2 text-neutral-500">
              Click a team name to add it to the comparison, or remove it.
            </p>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink text-left">
                  <th className="py-2 pr-3">Team</th>
                  <th className={th}>Home matches</th>
                  <th className={th}>Minimum spend (all competitions)</th>
                  <th className={th}>Average per match</th>
                  <th className="py-2 pr-3">By competition</th>
                </tr>
              </thead>
              <tbody>
                {teams.map((t) => (
                  <tr key={t.key} className="border-b border-rule align-top">
                    <td className="py-2 pr-3 font-bold">
                      <Link
                        href={teamLink(t.key)}
                        className={picked.includes(t.key) ? 'bg-accent/10 underline' : 'underline'}
                      >
                        {t.name}
                      </Link>
                    </td>
                    <td className={td}>{t.matches}</td>
                    <td className={`${td} font-bold`}>{kesText(t.spend)}</td>
                    <td className={td}>{t.avg !== null ? kesText(t.avg) : '-'}</td>
                    <td className="py-2 pr-3">
                      {t.byComp
                        .map(
                          (c) =>
                            `${c.competition}: ${kesText(c.spend)} (${c.matches}${c.unknown ? `, ${c.unknown} unknown` : ''})`,
                        )
                        .join(' · ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {cmp.teams.length >= 2 ? (
            <section className="mb-8">
              <h2 className="headline mb-1 text-3xl">Comparing {cmp.teams.length} teams</h2>
              <p className="kicker mb-4 text-neutral-500">
                Minimum spend per competition, and across all competitions.
              </p>
              <div className="mb-6 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-ink text-left">
                      <th className="py-2 pr-3">Competition</th>
                      {cmp.teams.map((t) => (
                        <th key={t.key} className={th}>
                          {t.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {cmp.competitions.map((c) => (
                      <tr key={c} className="border-b border-rule">
                        <td className="py-2 pr-3 font-bold">{c}</td>
                        {cmp.teams.map((t) => (
                          <td key={t.key} className={td}>
                            {t.cells[c] !== undefined ? kesText(t.cells[c]) : '-'}
                          </td>
                        ))}
                      </tr>
                    ))}
                    <tr className="border-t-2 border-ink font-bold">
                      <td className="py-2 pr-3">All competitions</td>
                      {cmp.teams.map((t) => (
                        <td key={t.key} className={td}>
                          {kesText(t.total)}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2 pr-3">Home matches</td>
                      {cmp.teams.map((t) => (
                        <td key={t.key} className={td}>
                          {t.matches}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              {cmp.competitions.map((c) => (
                <div key={c} className="mb-6">
                  <BarList
                    title={`${c}: minimum spend`}
                    rows={cmp.teams
                      .filter((t) => t.cells[c] !== undefined)
                      .map((t) => ({ label: t.name, value: t.cells[c] }))
                      .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))}
                    unit=" KES"
                  />
                </div>
              ))}
              <BarList
                title="All competitions: minimum spend"
                rows={cmp.teams
                  .map((t) => ({ label: t.name, value: t.total }))
                  .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))}
                unit=" KES"
              />
            </section>
          ) : picked.length === 1 ? (
            <p className="kicker mb-8 text-neutral-500">
              Pick one more team to compare their spend in each competition.
            </p>
          ) : null}

          {SHOW_GATE_PUBLICLY && (
            <section className="mb-8">
              <h2 className="headline mb-1 text-3xl">Venue spend against gate collection</h2>
              <p className="kicker mb-4 text-neutral-500">
                Shown for teams with at least {MIN_GATE_MATCHES} home matches that have both a venue
                hire cost and a gate collection. A free-entry match counts as nothing collected. Net
                and cover are minimums because venue spend is. Only totals are shown, never one
                match.
              </p>
              {gate.length === 0 ? (
                <p className="kicker">
                  No team has {MIN_GATE_MATCHES} home matches with both figures yet.
                </p>
              ) : (
                <>
                  <div className="mb-6 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-ink text-left">
                          <th className="py-2 pr-3">Team</th>
                          <th className={th}>Matches</th>
                          <th className={th}>Minimum venue spend</th>
                          <th className={th}>Gate collected</th>
                          <th className={th}>Net (at least)</th>
                          <th className={th}>Collected per KES of venue spend</th>
                          <th className={th}>Avg spend / match</th>
                          <th className={th}>Avg collected / match</th>
                          <th className={th}>Matches that did not cover the hire</th>
                        </tr>
                      </thead>
                      <tbody>
                        {gate.map((g) => (
                          <tr key={g.key} className="border-b border-rule">
                            <td className="py-2 pr-3 font-bold">{g.name}</td>
                            <td className={td}>{g.matches}</td>
                            <td className={td}>{kesText(g.spend)}</td>
                            <td className={td}>{kesText(g.collected)}</td>
                            <td className={`${td} font-bold`}>
                              {g.net < 0 ? `-${kesText(-g.net)}` : kesText(g.net)}
                            </td>
                            <td className={td}>{g.cover ?? '-'}</td>
                            <td className={td}>{kesText(g.avgSpend)}</td>
                            <td className={td}>{kesText(g.avgCollected)}</td>
                            <td className={td}>
                              {g.loss} of {g.matches}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <BarList
                    title="Venue spend (minimum)"
                    rows={gate.map((g) => ({
                      label: g.name,
                      value: g.spend,
                      note: `${g.matches} matches`,
                    }))}
                    unit=" KES"
                  />
                  <div className="mt-6">
                    <BarList
                      title="Gate collected"
                      rows={gate.map((g) => ({
                        label: g.name,
                        value: g.collected,
                        note: `${g.matches} matches`,
                      }))}
                      unit=" KES"
                    />
                  </div>
                </>
              )}
            </section>
          )}
        </>
      )}
      <p className="kicker mt-6 text-neutral-500">
        Spend counts the hire cost saved on each finished home match (an older match with none uses
        the stadium's current rate; with no rate it is left out, never counted as zero). The home
        team of a non-neutral match is counted as paying; a neutral match is charged to no team.
        Hire cost is the minimum a team spends: security, generator, ambulance and other provisions
        are not included.
      </p>
    </div>
  )
}
