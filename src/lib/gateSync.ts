/**
 * gateSync.ts
 * Keeps a Gate report in step with its match. A FINISHED match with a gate collection gets a linked
 * Gate report (the home team is the reporting club), created or updated from the match's gate
 * details. If the match is no longer finished, or the collection is cleared, the linked report is
 * removed. Matches without a collection stay only under Matches; the gate analysis still reads them.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'
import { formatMoney } from './money'
import { seasonOf } from './season'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export async function syncGateReport(payload: Payload, match: any) {
  const existing: any = (
    await payload.find({
      collection: 'gate-reports',
      where: { match: { equals: match.id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
  ).docs[0]

  if (match.status !== 'finished' || match.gateCollection == null) {
    if (existing)
      await payload.delete({ collection: 'gate-reports', id: existing.id, overrideAccess: true })
    return
  }

  const competition = idOf(match.competition)
  const comp: any = competition
    ? await payload
        .findByID({ collection: 'competitions', id: competition, depth: 0, overrideAccess: true })
        .catch(() => null)
    : null
  const data: any = {
    club: match.home,
    opponent: match.away,
    competition,
    season: comp?.season || seasonOf(match.kickoff),
    date: match.kickoff,
    amount: match.gateCollection,
    amountInput: formatMoney(match.gateCollection),
    match: match.id,
    homeAway: 'home',
    kickoffTime: new Date(match.kickoff).toLocaleTimeString('en-GB', {
      timeZone: 'Africa/Nairobi',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }),
    stadium: idOf(match.stadium) ?? null,
    vvip: match.vvip,
    vip: match.vip,
    regular: match.regular,
    totalTicketsSold: match.totalTicketsSold ?? null,
    totalAttendance: match.totalAttendance ?? null,
    saleChannel: match.saleChannel ?? null,
    ticketPlatform: idOf(match.ticketPlatform) ?? null,
    ticketUrl: match.ticketUrl ?? null,
  }
  if (existing)
    await payload.update({
      collection: 'gate-reports',
      id: existing.id,
      data,
      overrideAccess: true,
    })
  else await payload.create({ collection: 'gate-reports', data, overrideAccess: true })
}
