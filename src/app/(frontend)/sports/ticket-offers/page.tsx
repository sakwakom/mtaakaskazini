/**
 * sports/ticket-offers/page.tsx
 * /sports/ticket-offers: early bird and flash sale ticket offers across finished matches. Filters:
 * competition, competition gender, season and a date range. Shows how many games had each offer,
 * attendance and gate collection averages with and without an offer (only where the club provided
 * them, and only for groups of at least 3 matches), season-long offer prices against the regular,
 * VIP and VVIP prices (from 3 offers in a season), each offered game with the opponent's league
 * position at kickoff, how often offers appear in same-county fixtures against other fixtures,
 * the offers by opponent position band, and counted Buy ticket clicks. Every comparison describes
 * different groups of matches: it does not show that an offer caused the difference. Attendance
 * and gate collection are staff-only data elsewhere, so only group averages are shown, never one
 * match's figure. See lib/ticketPromos.ts for the exact rules.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import type { Where } from 'payload'
import { BarList } from '@/components/BarList'
import { getPayloadClient } from '@/lib/articles'
import { kesText } from '@/lib/money'
import { pageMeta } from '@/lib/seo'
import {
  MIN_GROUP,
  SHOW_ATTENDANCE_GATE_PUBLICLY,
  derbyTable,
  offeredGames,
  positionBands,
  rowsOf,
  seasonPrices,
  totals,
  withOrWithout,
} from '@/lib/ticketPromos'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Ticket offers',
  description:
    'Early bird and flash sale ticket offers: which games had them, prices against the other tiers, attendance and opponent position.',
  path: '/sports/ticket-offers',
})

const sel = 'w-full border border-ink p-2 text-sm'
const th = 'py-2 pr-3 text-right'
const td = 'py-2 pr-3 text-right'
const DAY = /^\d{4}-\d{2}-\d{2}$/
const GENDERS = [
  { label: 'Men', value: 'men' },
  { label: 'Women', value: 'women' },
  { label: 'Mixed', value: 'mixed' },
]
const n0 = (n: number) => n.toLocaleString('en-US')
const dash = (v: string | number | null) => (v === null || v === undefined ? '-' : String(v))
const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`
}

export default async function TicketOffersPage({
  searchParams,
}: {
  searchParams: Promise<{
    competition?: string
    gender?: string
    season?: string
    from?: string
    to?: string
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

  const [matchesRes, clicksRes] = await Promise.all([
    payload.find({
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
        awayTeam: true,
        home: true,
        away: true,
        kickoff: true,
        competition: true,
        isNeutral: true,
        status: true,
        homeScore: true,
        awayScore: true,
        freeEntry: true,
        regular: true,
        vip: true,
        vvip: true,
        earlyBird: true,
        flashSale: true,
        totalAttendance: true,
        gateCollection: true,
      },
      limit: 10000,
      pagination: false,
      depth: 1,
    }),
    payload.find({
      collection: 'ticket-clicks',
      select: { match: true },
      limit: 50000,
      pagination: false,
      depth: 0,
    }),
  ])

  const clicks = new Map<number, number>()
  for (const c of clicksRes.docs as any[]) {
    const id = typeof c.match === 'object' ? c.match?.id : c.match
    if (id != null) clicks.set(id, (clicks.get(id) ?? 0) + 1)
  }

  const all = rowsOf(matchesRes.docs as any[], clicks)
  const seasons = [...new Set(all.map((r) => r.season))].sort().reverse()
  const season = sp.season && seasons.includes(sp.season) ? sp.season : undefined
  const rows = all.filter(
    (r) => (!season || r.season === season) && (!from || r.date >= from) && (!to || r.date <= to),
  )

  const compById = new Map<number, any>(comps.map((c) => [c.id as number, c]))
  const tot = totals(rows)
  const groups = withOrWithout(rows)
  const noOffer = groups.find((g) => g.label === 'No offer')!
  // season prices use every season (the season filter would hide the trend)
  const seasonRows = all.filter((r) => (!from || r.date >= from) && (!to || r.date <= to))
  const prices = seasonPrices(seasonRows)
  const games = offeredGames(rows, matchesRes.docs as any[], compById)
  const bands = positionBands(games)
  const derby = derbyTable(rows)

  const filtered = Boolean(compId || gender || season || from || to)

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">Ticket offers</h1>
      <p className="mb-4 max-w-2xl text-neutral-700">
        Early bird and flash sale offers across finished matches. Each comparison below describes
        different groups of matches: a difference between them does not show that an offer caused
        it.
      </p>

      <form
        action="/sports/ticket-offers"
        className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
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
        <div className="flex items-center gap-4">
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
          {filtered && (
            <Link href="/sports/ticket-offers" className="kicker underline">
              Clear
            </Link>
          )}
        </div>
      </form>

      {rows.length === 0 ? (
        <p className="kicker">No finished home matches with a stadium match these filters.</p>
      ) : (
        <>
          <section className="mb-8 overflow-x-auto">
            <h2 className="kicker mb-2">Games with offers</h2>
            <table className="w-full max-w-xl text-sm">
              <tbody>
                {[
                  ['Finished matches in view', tot.finished],
                  ['Games with any offer', tot.withOffer],
                  ['Games with an early bird', tot.early],
                  ['Games with a flash sale', tot.flash],
                  ['Games with both', tot.both],
                  ['Buy ticket clicks on offered games', tot.clicksOffered],
                  ['Buy ticket clicks on other games', tot.clicksOther],
                ].map(([k, v]) => (
                  <tr key={String(k)} className="border-b border-rule">
                    <td className="py-2 pr-3">{k}</td>
                    <td className="py-2 text-right font-bold">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="kicker mt-2 text-neutral-500">
              Neutral-venue matches are left out. Clicks are counted once per browser per match per
              30 minutes, with no personal data stored, and cover all time rather than the filters
              above.
            </p>
          </section>

          {SHOW_ATTENDANCE_GATE_PUBLICLY && (
            <section className="mb-8">
              <h2 className="headline mb-1 text-3xl">Attendance and gate collection</h2>
              <p className="kicker mb-4 text-neutral-500">
                Averages where the club provided the figure. A group is shown once it has at least{' '}
                {MIN_GROUP} matches with that figure. A free-entry match counts as nothing
                collected. These are different groups of matches: the table does not show that an
                offer changed attendance or collection.
              </p>
              <div className="mb-6 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-ink text-left">
                      <th className="py-2 pr-3">Group</th>
                      <th className={th}>Matches</th>
                      <th className={th}>With attendance</th>
                      <th className={th}>Average attendance</th>
                      <th className={th}>With gate collection</th>
                      <th className={th}>Average gate collection</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groups.map((g) => (
                      <tr key={g.label} className="border-b border-rule">
                        <td className="py-2 pr-3 font-bold">{g.label}</td>
                        <td className={td}>{g.matches}</td>
                        <td className={td}>{g.withAttendance}</td>
                        <td className={td}>
                          {g.avgAttendance !== null ? n0(g.avgAttendance) : '-'}
                        </td>
                        <td className={td}>{g.withCollection}</td>
                        <td className={td}>
                          {g.avgCollection !== null ? kesText(g.avgCollection) : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {noOffer.matches === 0 ? (
                <p className="kicker text-neutral-500">
                  Every match in view had an offer, so there is no group to compare against.
                </p>
              ) : (
                <>
                  <BarList
                    title="Average attendance by group"
                    rows={groups
                      .filter((g) => g.avgAttendance !== null)
                      .map((g) => ({
                        label: g.label,
                        value: g.avgAttendance as number,
                        note: `${g.withAttendance} matches with attendance`,
                      }))}
                  />
                  <div className="mt-6">
                    <BarList
                      title="Average gate collection by group"
                      rows={groups
                        .filter((g) => g.avgCollection !== null)
                        .map((g) => ({
                          label: g.label,
                          value: g.avgCollection as number,
                          note: `${g.withCollection} matches with a collection`,
                        }))}
                      unit=" KES"
                    />
                  </div>
                </>
              )}
            </section>
          )}

          <section className="mb-8">
            <h2 className="headline mb-1 text-3xl">Offer prices against the other tiers</h2>
            <p className="kicker mb-4 text-neutral-500">
              Season by season, once a season has at least {MIN_GROUP} matches with that offer. The
              average tier prices are those of the same matches. The discount is the share taken off
              the tier the offer is for, averaged over matches where that tier price is known.
            </p>
            {prices.length === 0 ? (
              <p className="kicker">
                No season has {MIN_GROUP} matches with the same kind of offer yet.
              </p>
            ) : (
              <>
                <div className="mb-6 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-ink text-left">
                        <th className="py-2 pr-3">Season</th>
                        <th className="py-2 pr-3">Offer</th>
                        <th className={th}>Matches</th>
                        <th className={th}>Average offer price</th>
                        <th className={th}>Average Regular</th>
                        <th className={th}>Average VIP</th>
                        <th className={th}>Average VVIP</th>
                        <th className={th}>Average discount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {prices.map((p) => (
                        <tr key={`${p.season}${p.kind}`} className="border-b border-rule">
                          <td className="py-2 pr-3 font-bold">{p.season}</td>
                          <td className="py-2 pr-3">{p.label}</td>
                          <td className={td}>{p.matches}</td>
                          <td className={`${td} font-bold`}>{kesText(p.avgOffer)}</td>
                          <td className={td}>
                            {p.avgTier.regular !== null ? kesText(p.avgTier.regular) : '-'}
                          </td>
                          <td className={td}>
                            {p.avgTier.vip !== null ? kesText(p.avgTier.vip) : '-'}
                          </td>
                          <td className={td}>
                            {p.avgTier.vvip !== null ? kesText(p.avgTier.vvip) : '-'}
                          </td>
                          <td className={td}>
                            {p.avgDiscountPct !== null ? `${p.avgDiscountPct}%` : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <BarList
                  title="Average offer price per season"
                  rows={prices.map((p) => ({
                    label: `${p.season} ${p.label}`,
                    value: p.avgOffer,
                    note: `${p.matches} matches${p.avgDiscountPct !== null ? ` · ${p.avgDiscountPct}% off` : ''}`,
                  }))}
                  unit=" KES"
                />
              </>
            )}
          </section>

          <section className="mb-8">
            <h2 className="headline mb-1 text-3xl">Opponent position and derbies</h2>
            <p className="kicker mb-4 text-neutral-500">
              The opponent's league position is worked out at kickoff, from the competition's
              finished matches before that day. It is shown for league competitions with at least 3
              teams in the table. A derby here means a same-county fixture, because that is what the
              data can say; it is not a rivalry flag.
            </p>

            <div className="mb-6 overflow-x-auto">
              <table className="w-full max-w-2xl text-sm">
                <thead>
                  <tr className="border-b border-ink text-left">
                    <th className="py-2 pr-3">Fixtures</th>
                    <th className={th}>Matches</th>
                    <th className={th}>With an offer</th>
                    <th className={th}>Share with an offer</th>
                  </tr>
                </thead>
                <tbody>
                  {derby.map((d) => (
                    <tr key={d.label} className="border-b border-rule">
                      <td className="py-2 pr-3 font-bold">{d.label}</td>
                      <td className={td}>{d.fixtures}</td>
                      <td className={td}>{d.withOffer}</td>
                      <td className={td}>{d.pct !== null ? `${d.pct}%` : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <BarList
              title="Games with an offer, by the opponent's league position at kickoff"
              rows={bands.bands.map((b) => ({ label: b.label, value: b.games }))}
            />
            {bands.unknown > 0 && (
              <p className="kicker mt-2 text-neutral-500">
                {bands.unknown} offered game{bands.unknown === 1 ? ' has' : 's have'} no opponent
                position (not a league, or too few matches played before it).
              </p>
            )}

            <h3 className="kicker mb-2 mt-6">Every game with an offer</h3>
            {games.length === 0 ? (
              <p className="kicker">No finished match in view had an early bird or a flash sale.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-ink text-left">
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Match</th>
                      <th className="py-2 pr-3">Competition</th>
                      <th className="py-2 pr-3">Offer (hours open)</th>
                      <th className={th}>Opponent position</th>
                      <th className="py-2 pr-3">Same county</th>
                      <th className={th}>Buy ticket clicks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {games.slice(0, 200).map((g) => (
                      <tr key={g.matchId} className="border-b border-rule">
                        <td className="whitespace-nowrap py-2 pr-3">{g.date}</td>
                        <td className="py-2 pr-3 font-bold">
                          {g.home} v {g.away}
                        </td>
                        <td className="py-2 pr-3">{g.competition || '-'}</td>
                        <td className="py-2 pr-3">{g.daysOffered}</td>
                        <td className={td}>
                          {g.oppPos ? `${ordinal(g.oppPos.pos)} of ${g.oppPos.of}` : '-'}
                        </td>
                        <td className="py-2 pr-3">
                          {g.sameCounty === null ? '-' : g.sameCounty ? 'Yes' : 'No'}
                        </td>
                        <td className={td}>{dash(g.clicks)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {games.length > 200 && (
                  <p className="kicker mt-2 text-neutral-500">Showing 200 of {games.length}.</p>
                )}
              </div>
            )}
          </section>
        </>
      )}
      <p className="kicker mt-6 text-neutral-500">
        Only finished, non-neutral matches with a stadium are counted. Attendance and gate
        collection come from clubs and are used only where provided; a match without a figure is
        left out of that comparison, never counted as zero (a free-entry match counts as nothing
        collected). Averages are group averages and are never one match's figure. The opponent's
        position uses the competition's own points for a win and a draw, then goal difference and
        goals scored. Comparisons describe groups of matches: they do not show that an offer caused
        any difference.
      </p>
    </div>
  )
}
