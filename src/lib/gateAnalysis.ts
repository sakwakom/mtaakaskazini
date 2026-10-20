/**
 * gateAnalysis.ts
 * Pure maths for the staff gate analysis page. toRow() flattens either a finished match or a
 * stand-alone gate report into one row (stadium, competition, platform, channel, kickoff time,
 * attendance, tickets sold, collection). rollup() groups rows by any key and totals games,
 * attendance (averaged over rows that have it), tickets sold and collection.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
export type GateRow = {
  date: string
  stadium: string
  competition: string
  platform: string
  channel: string
  kickoff: string | null
  attendance: number | null
  sold: number | null
  amount: number
}
export type Roll = {
  key: string
  games: number
  attendance: number
  counted: number
  avg: number | null
  sold: number
  collection: number
}

const NONE = 'Not recorded'
const nameOf = (v: any) => (v && typeof v === 'object' ? v.name : null) ?? NONE
const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-GB', {
    timeZone: 'Africa/Nairobi',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })

export const toRow = (d: any): GateRow => ({
  date: d.date ?? d.kickoff,
  stadium: nameOf(d.stadium),
  competition: nameOf(d.competition),
  platform: nameOf(d.ticketPlatform),
  channel: d.saleChannel ?? 'unknown',
  kickoff: d.kickoffTime ?? (d.kickoff ? timeOf(d.kickoff) : null),
  attendance: d.totalAttendance ?? null,
  sold: d.totalTicketsSold ?? null,
  amount: d.gateCollection ?? d.amount ?? 0,
})

export function rollup(rows: GateRow[], keyOf: (r: GateRow) => string): Roll[] {
  const m = new Map<string, Roll>()
  for (const r of rows) {
    const k = keyOf(r)
    const x = m.get(k) ?? {
      key: k,
      games: 0,
      attendance: 0,
      counted: 0,
      avg: null,
      sold: 0,
      collection: 0,
    }
    x.games++
    x.collection += r.amount
    x.sold += r.sold ?? 0
    if (r.attendance != null) {
      x.attendance += r.attendance
      x.counted++
    }
    m.set(k, x)
  }
  return [...m.values()].map((x) => ({
    ...x,
    avg: x.counted ? Math.round(x.attendance / x.counted) : null,
  }))
}

export const monthOf = (r: GateRow) =>
  new Date(r.date).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' }).slice(0, 7)
export const hourOf = (r: GateRow) => (r.kickoff ? `${r.kickoff.slice(0, 2)}:00` : NONE)
export const CHANNEL: Record<string, string> = {
  online: 'Online only',
  gate: 'At the gate only',
  both: 'Online and at the gate',
  unknown: NONE,
}
