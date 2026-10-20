/**
 * gate-analysis/page.tsx
 * Staff-only analysis at /gate-analysis (editors and admins; others get a 404). It reads FINISHED
 * MATCHES that have any gate data (stadium, attendance, collection, sales channel or platform) plus
 * stand-alone gate reports with no match, so stadium usage and attendance work even when a club
 * reports no money. Filters: date range, stadium, competition. Shows totals, stadium usage (games
 * per stadium, or for one stadium per competition and per month), attendance by kickoff hour, and
 * ticket platform usage with how tickets were sold.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Where } from 'payload'
import { BarList } from '@/components/BarList'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { CHANNEL, hourOf, monthOf, rollup, toRow } from '@/lib/gateAnalysis'
import { formatMoney, kesText } from '@/lib/money'

export const dynamic = 'force-dynamic'
const ok = (d?: string) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : undefined)
const sel = 'w-full border border-ink p-2 text-sm'
const byGames = (a: { games: number }, b: { games: number }) => b.games - a.games

export default async function GateAnalysis({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; stadium?: string; competition?: string }>
}) {
  if (!isEditorOrAdmin(await getCurrentUser())) notFound()
  const sp = await searchParams
  const from = ok(sp.from)
  const to = ok(sp.to)
  const stadiumId = Number(sp.stadium) || undefined
  const compId = Number(sp.competition) || undefined

  const shared = (dateField: string): Where[] => [
    ...(from ? [{ [dateField]: { greater_than_equal: `${from}T00:00:00+03:00` } }] : []),
    ...(to ? [{ [dateField]: { less_than_equal: `${to}T23:59:59+03:00` } }] : []),
    ...(stadiumId ? [{ stadium: { equals: stadiumId } }] : []),
    ...(compId ? [{ competition: { equals: compId } }] : []),
  ]

  const payload = await getPayloadClient()
  const [matches, reports, stadiums, comps] = await Promise.all([
    payload.find({
      collection: 'matches',
      limit: 5000,
      pagination: false,
      depth: 1,
      where: {
        and: [
          { status: { equals: 'finished' } },
          {
            or: [
              { stadium: { exists: true } },
              { totalAttendance: { exists: true } },
              { gateCollection: { exists: true } },
              { saleChannel: { exists: true } },
              { ticketPlatform: { exists: true } },
            ],
          },
          ...shared('kickoff'),
        ],
      },
    }),
    payload.find({
      collection: 'gate-reports',
      where: { and: [{ match: { exists: false } }, ...shared('date')] },
      limit: 5000,
      pagination: false,
      depth: 1,
    }),
    payload.find({ collection: 'stadiums', sort: 'name', limit: 500, depth: 0 }),
    payload.find({ collection: 'competitions', sort: 'name', limit: 500, depth: 0 }),
  ])
  const rows = [...(matches.docs as any[]), ...(reports.docs as any[])].map(toRow)
  const stadiumName = stadiums.docs.find((s) => s.id === stadiumId)?.name

  const total = rollup(rows, () => 'all')[0]
  const asBars = (list: ReturnType<typeof rollup>) =>
    list.map((r) => ({
      label: r.key,
      value: r.games,
      note: r.avg != null ? `avg attendance ${formatMoney(r.avg)}` : '',
    }))
  const hours = rollup(rows, hourOf).sort((a, b) => a.key.localeCompare(b.key))
  const platforms = rollup(rows, (r) => r.platform).sort(byGames)
  const channels = rollup(rows, (r) => CHANNEL[r.channel] ?? r.channel).sort(byGames)

  return (
    <div className="py-10">
      <p className="kicker">Staff only</p>
      <h1 className="headline mb-4 border-b border-ink pb-3 text-5xl md:text-6xl">Gate analysis</h1>

      <form className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="kicker">
          From <input type="date" name="from" defaultValue={from} className={sel} />
        </label>
        <label className="kicker">
          To <input type="date" name="to" defaultValue={to} className={sel} />
        </label>
        <label className="kicker">
          Stadium
          <select name="stadium" defaultValue={stadiumId ?? ''} className={sel}>
            <option value="">All stadiums</option>
            {stadiums.docs.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="kicker">
          Competition
          <select name="competition" defaultValue={compId ?? ''} className={sel}>
            <option value="">All competitions</option>
            {comps.docs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end gap-4">
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
          <Link href="/gate-analysis" className="kicker underline">
            Clear
          </Link>
        </div>
      </form>

      {!total ? (
        <p className="kicker">No finished matches or gate reports match these filters.</p>
      ) : (
        <>
          <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              ['Matches', String(total.games)],
              ['Total attendance', formatMoney(total.attendance)],
              ['Average attendance', total.avg != null ? formatMoney(total.avg) : '-'],
              ['Total collection', kesText(total.collection)],
            ].map(([k, v]) => (
              <div key={k} className="border border-rule p-4">
                <p className="kicker text-neutral-500">{k}</p>
                <p className="headline text-3xl">{v}</p>
              </div>
            ))}
          </div>

          {stadiumName ? (
            <>
              <BarList
                title={`Games at ${stadiumName} by competition`}
                rows={asBars(rollup(rows, (r) => r.competition).sort(byGames))}
              />
              <BarList
                title={`Games at ${stadiumName} by month`}
                rows={asBars(rollup(rows, monthOf).sort((a, b) => a.key.localeCompare(b.key)))}
              />
            </>
          ) : (
            <BarList
              title="Games by stadium"
              rows={asBars(rollup(rows, (r) => r.stadium).sort(byGames))}
            />
          )}

          <BarList
            title="Average attendance by kickoff hour (does kickoff time matter?)"
            rows={hours.map((h) => ({
              label: h.key,
              value: h.avg ?? 0,
              note: `${h.games} game(s)`,
            }))}
          />

          <section className="mb-8 overflow-x-auto">
            <h3 className="kicker mb-2 border-b border-ink pb-1">Ticket platforms</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink text-left">
                  <th className="py-2 pr-3">Platform</th>
                  <th className="py-2 pr-3 text-right">Games</th>
                  <th className="py-2 pr-3 text-right">Tickets Sale Point</th>
                  <th className="py-2 text-right">Collection</th>
                </tr>
              </thead>
              <tbody>
                {platforms.map((p) => (
                  <tr key={p.key} className="border-b border-rule">
                    <td className="py-2 pr-3 font-bold">{p.key}</td>
                    <td className="py-2 pr-3 text-right">{p.games}</td>
                    <td className="py-2 pr-3 text-right">{formatMoney(p.sold)}</td>
                    <td className="py-2 text-right">{kesText(p.collection)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <BarList
            title="How tickets were sold"
            rows={channels.map((c) => ({ label: c.key, value: c.games }))}
          />
        </>
      )}
      <p className="kicker text-neutral-500">
        Clubs report voluntarily, so figures are incomplete. Averages count only rows that include
        attendance. &ldquo;Not recorded&rdquo; means the field was left empty. Matches with no gate
        data at all are not counted.
      </p>
    </div>
  )
}
