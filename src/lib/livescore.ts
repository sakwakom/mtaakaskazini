import { getPayloadClient } from './articles'

export const NAIROBI = 'Africa/Nairobi'
export const todayNairobi = () => new Date().toLocaleDateString('en-CA', { timeZone: NAIROBI })
export const shiftDate = (date: string, days: number) =>
  new Date(new Date(`${date}T12:00:00+03:00`).getTime() + days * 86400000).toLocaleDateString(
    'en-CA',
    { timeZone: NAIROBI },
  )

export type MatchRow = {
  id: number
  competition: string
  sport: string
  sportSlug: string
  home: string
  away: string
  homeScore: number | null
  awayScore: number | null
  status: string
  minute: string | null
  kickoff: string
  note: string | null
  gate: string | null
}

export async function getMatchesForDate(date: string, sportSlug?: string): Promise<MatchRow[]> {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { kickoff: { greater_than_equal: `${date}T00:00:00+03:00` } },
        { kickoff: { less_than_equal: `${date}T23:59:59.999+03:00` } },
        { hidden: { not_equals: true } },
      ],
    },
    sort: 'kickoff',
    limit: 300,
    depth: 2,
  })

  const rows: MatchRow[] = []
  for (const m of res.docs) {
    const comp = typeof m.competition === 'object' && m.competition ? m.competition : null
    if (!comp || comp.active === false) continue
    const sport = typeof comp.sport === 'object' && comp.sport ? comp.sport : null
    if (sportSlug && sport?.slug !== sportSlug) continue
    rows.push({
      id: m.id,
      competition: comp.name,
      sport: sport?.name ?? '',
      sportSlug: sport?.slug ?? '',
      home: m.home,
      away: m.away,
      homeScore: m.homeScore ?? null,
      awayScore: m.awayScore ?? null,
      status: m.status,
      minute: m.minute ?? null,
      kickoff: m.kickoff,
      note: m.note ?? null,
      gate: m.freeEntry
        ? 'Free entry'
        : m.tickets && m.tickets.length
          ? m.tickets
              .map((t) => `${t.tier === 'Other' ? t.customName || 'Other' : t.tier} ${t.price}`)
              .join(' · ')
          : null,
    })
  }
  // live first, then by kickoff time
  return rows.sort(
    (a, b) =>
      Number(['live', 'halftime'].includes(b.status)) -
        Number(['live', 'halftime'].includes(a.status)) || a.kickoff.localeCompare(b.kickoff),
  )
}
