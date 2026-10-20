/**
 * livescore.ts
 * Reads the matches shown on the livescore for one day. Team logos come from the Teams collection
 * when a team record exists (matched by name), otherwise the row has no logo. A match that is still
 * "scheduled" after its kickoff time is reported as "live" until staff mark it finished, so manual
 * matches go live on their own. Round or gameweek labels are included for league and series games.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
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
  homeLogo: string | null
  awayLogo: string | null
  homeScore: number | null
  awayScore: number | null
  status: string
  minute: string | null
  kickoff: string
  note: string | null
  round: string | null
  gate: string | null
}

const LIVE = ['live', 'halftime']
const logoIndex = (teams: any[]) =>
  new Map(teams.map((t) => [String(t.name).trim().toLowerCase(), t.logo?.url ?? null]))

const TIER_LABEL = [
  ['regular', 'Regular'],
  ['vip', 'VIP'],
  ['vvip', 'VVIP'],
] as const

function gateText(m: any): string | null {
  if (m.freeEntry) return 'Free entry'

  const tiers = TIER_LABEL.filter(([k]) => m[k]?.price != null).map(
    ([k, l]) => `${l} ${m[k].price}`,
  )

  if (tiers.length) return tiers.join(' · ')

  return m.tickets?.length
    ? m.tickets
        .map((t: any) => `${t.tier === 'Other' ? t.customName || 'Other' : t.tier} ${t.price}`)
        .join(' · ')
    : null
}

export async function getMatchesForDate(date: string, sportSlug?: string): Promise<MatchRow[]> {
  const payload = await getPayloadClient()
  const [res, teams] = await Promise.all([
    payload.find({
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
    }),
    payload
      .find({ collection: 'teams', limit: 1000, depth: 1 })
      .catch(() => ({ docs: [] as any[] })),
  ])
  const logos = logoIndex(teams.docs as any[])
  const now = Date.now()

  const rows: MatchRow[] = []
  for (const m of res.docs as any[]) {
    const comp = typeof m.competition === 'object' && m.competition ? m.competition : null
    if (!comp || comp.active === false) continue
    const sport = typeof comp.sport === 'object' && comp.sport ? comp.sport : null
    if (sportSlug && sport?.slug !== sportSlug) continue

    // a scheduled match whose kickoff has passed is live until staff mark it finished
    const status =
      m.status === 'scheduled' && new Date(m.kickoff).getTime() <= now ? 'live' : m.status

    rows.push({
      id: m.id,
      competition: comp.name,
      sport: sport?.name ?? '',
      sportSlug: sport?.slug ?? '',
      home: m.home,
      away: m.away,
      homeLogo: logos.get(String(m.home).trim().toLowerCase()) ?? null,
      awayLogo: logos.get(String(m.away).trim().toLowerCase()) ?? null,
      homeScore: m.homeScore ?? null,
      awayScore: m.awayScore ?? null,
      status,
      minute: m.minute ?? null,
      kickoff: m.kickoff,
      note: m.note ?? null,
      round: m.round ?? null,
      gate: gateText(m),
    })
  }

  // live first, then by kickoff time
  return rows.sort(
    (a, b) =>
      Number(LIVE.includes(b.status)) - Number(LIVE.includes(a.status)) ||
      a.kickoff.localeCompare(b.kickoff),
  )
}
