/**
 * sports/referees/page.tsx
 * /sports/referees: referee tracking from finished matches. Filters: competition, format (league,
 * cup, tournament, friendly) and season. Shows a table (matches, matches as centre referee, yellow
 * and red cards, penalties, cards per centre match) and a chart of cards per match. Choosing a
 * referee (?ref=ID) adds a month-by-month cards chart. Cards and penalties are the events staff
 * entered on each match, and count for the centre referee.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import type { Where } from 'payload'
import { BarList } from '@/components/BarList'
import { getPayloadClient } from '@/lib/articles'
import { COMPETITION_FORMATS } from '@/lib/matchLists'
import { monthlyCards, refereeStats } from '@/lib/refereeStats'
import { seasonOf } from '@/lib/season'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Referees',
  description: 'Referee appointments, cards and penalties through the season.',
  path: '/sports/referees',
})

const sel = 'w-full border border-ink p-2 text-sm'
const per = (n: number, d: number) => (d ? Math.round((n / d) * 100) / 100 : 0)

export default async function RefereesPage({
  searchParams,
}: {
  searchParams: Promise<{ competition?: string; format?: string; season?: string; ref?: string }>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const comps = (
    await payload.find({ collection: 'competitions', sort: 'name', limit: 500, depth: 0 })
  ).docs as any[]

  const compId = Number(sp.competition) || undefined
  const format = COMPETITION_FORMATS.find((f) => f.value === sp.format)?.value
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
  const withOfficials = all.filter((m) => (m.officials ?? []).length)

  const seasons = [...new Set(withOfficials.map((m) => seasonOf(m.kickoff)))].sort().reverse()
  const season = sp.season && seasons.includes(sp.season) ? sp.season : undefined
  const matches = season
    ? withOfficials.filter((m) => seasonOf(m.kickoff) === season)
    : withOfficials

  const rows = refereeStats(matches)
  const refId = Number(sp.ref) || undefined
  const chosen = rows.find((r) => r.id === refId)
  const cardsPerMatch = rows
    .filter((r) => r.centre > 0)
    .map((r) => ({
      label: r.name,
      value: per(r.yellow + r.red, r.centre),
      note: `${r.centre} match${r.centre === 1 ? '' : 'es'} as centre referee`,
    }))
    .sort((a, b) => b.value - a.value)

  const link = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({
      competition: compId ? String(compId) : undefined,
      format,
      season,
      ...p,
    }).forEach(([k, v]) => v && u.set(k, v))
    const s = u.toString()
    return s ? `/sports/referees?${s}` : '/sports/referees'
  }

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">Referees</h1>
      <p className="mb-4 max-w-2xl text-neutral-700">
        Appointments, cards and penalties from the matches we cover. Cards and penalties count for
        the centre referee.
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
        <div className="flex items-center gap-4">
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
          <Link href="/sports/referees" className="kicker underline">
            Clear
          </Link>
        </div>
      </form>

      {rows.length === 0 ? (
        <p className="kicker">No finished matches with officials match these filters.</p>
      ) : (
        <>
          <section className="mb-8 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink text-left">
                  <th className="py-2 pr-3">Referee</th>
                  {['Matches', 'As CR', 'Yellow', 'Red', 'Penalties', 'Cards / match'].map((h) => (
                    <th key={h} className="py-2 pr-3 text-right">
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
                    {[
                      r.matches,
                      r.centre,
                      r.yellow,
                      r.red,
                      r.penalties,
                      r.centre ? per(r.yellow + r.red, r.centre) : '-',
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
                {chosen.matches} matches · {chosen.centre} as centre referee · {chosen.penalties}{' '}
                penalties
              </p>
              <BarList
                title="Cards per month (centre referee matches)"
                rows={monthlyCards(matches, chosen.id).map((m) => ({
                  label: m.month,
                  value: m.cards,
                }))}
              />
            </section>
          )}
        </>
      )}
      <p className="kicker mt-6 text-neutral-500">
        Figures come from the events entered on each match, so a match with no events entered counts
        as zero cards.
      </p>
    </div>
  )
}
