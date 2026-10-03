import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Where } from 'payload'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'

export const dynamic = 'force-dynamic'

const kes = (n: number) => `KES ${n.toLocaleString('en-KE')}`

export default async function GateReport({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>
}) {
  const user = await getCurrentUser()
  if (!isEditorOrAdmin(user)) notFound()

  const sp = await searchParams
  const ok = (d?: string) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : undefined)
  const from = ok(sp.from)
  const to = ok(sp.to)

  const payload = await getPayloadClient()
  const where: Where = {
    and: [
      { gateCollection: { exists: true } },
      ...(from ? [{ kickoff: { greater_than_equal: `${from}T00:00:00+03:00` } }] : []),
      ...(to ? [{ kickoff: { less_than_equal: `${to}T23:59:59+03:00` } }] : []),
    ],
  }
  const res = await payload.find({
    collection: 'matches',
    where,
    sort: '-kickoff',
    limit: 5000,
    pagination: false,
    depth: 1,
    user,
    overrideAccess: false,
  })

  const byComp = new Map<string, { total: number; games: number }>()
  let total = 0
  for (const m of res.docs) {
    const amount = m.gateCollection ?? 0
    const name = typeof m.competition === 'object' && m.competition ? m.competition.name : 'Unknown'
    const row = byComp.get(name) ?? { total: 0, games: 0 }
    row.total += amount
    row.games += 1
    byComp.set(name, row)
    total += amount
  }

  return (
    <div className="mx-auto max-w-3xl py-12">
      <p className="kicker">Staff only</p>
      <h1 className="headline mb-4 text-5xl">Gate collections</h1>

      <form className="mb-6 flex flex-wrap items-end gap-3">
        <label className="kicker">
          From{' '}
          <input
            type="date"
            name="from"
            defaultValue={from}
            className="ml-1 border border-ink p-2"
          />
        </label>
        <label className="kicker">
          To{' '}
          <input type="date" name="to" defaultValue={to} className="ml-1 border border-ink p-2" />
        </label>
        <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
        <Link href="/gate-report" className="kicker underline">
          Clear
        </Link>
      </form>

      <p className="headline mb-6 border-y border-ink py-3 text-4xl">
        Total: {kes(total)}{' '}
        <span className="kicker text-neutral-500">from {res.docs.length} reported game(s)</span>
      </p>

      <h2 className="kicker mb-2 border-b border-ink pb-1">By competition</h2>
      {[...byComp.entries()].map(([name, r]) => (
        <div key={name} className="flex justify-between border-b border-rule py-2">
          <span>
            {name} <span className="kicker text-neutral-500">({r.games} games)</span>
          </span>
          <strong>{kes(r.total)}</strong>
        </div>
      ))}

      <h2 className="kicker mt-8 mb-2 border-b border-ink pb-1">Each game</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <tbody>
            {res.docs.map((m) => (
              <tr key={m.id} className="border-b border-rule">
                <td className="py-2 pr-3 whitespace-nowrap">
                  {new Date(m.kickoff).toLocaleDateString('en-KE', { timeZone: 'Africa/Nairobi' })}
                </td>
                <td className="py-2 pr-3">
                  {m.home} v {m.away}
                </td>
                <td className="py-2 text-right font-bold whitespace-nowrap">
                  {kes(m.gateCollection ?? 0)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {res.docs.length === 0 && (
        <p className="kicker mt-4">No gate collections reported in this range.</p>
      )}
    </div>
  )
}
