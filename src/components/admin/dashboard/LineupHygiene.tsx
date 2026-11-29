import React from 'react'
import Link from 'next/link'
import type { Payload } from 'payload'

export default async function LineupHygiene({ payload }: { payload: Payload }) {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
  const start = `${today}T00:00:00+03:00`
  const end = `${today}T23:59:59.999+03:00`

  const compFilter = { or: [
    { 'competition.name': { like: 'Kenya Cup' } },
    { 'competition.name': { like: 'Kenya Premier League' } },
    { 'competition.name': { like: 'KPL' } },
    { 'competition.name': { like: 'Women Premier League' } },
    { 'competition.name': { like: 'WPL' } },
  ]}

  const matchesRes = await payload.find({
    collection: 'matches',
    where: { and: [ compFilter, { or: [
      { status: { in: ['live', 'halftime'] } },
      { and: [{ status: { equals: 'scheduled' } }, { kickoff: { greater_than_equal: start } }, { kickoff: { less_than_equal: end } }] }
    ]}]},
    limit: 50, depth: 2, overrideAccess: true,
  })

  const matches = matchesRes.docs as any[]
  if (matches.length === 0) return <p style={{ margin: 0, fontSize: 13, opacity: 0.7 }}>No active matches in KPL/WPL/Kenya Cup today.</p>

  const matchIds = matches.map((m) => m.id)
  const lineupsRes = await payload.find({
    collection: 'lineups', where: { match: { in: matchIds } }, limit: 200, depth: 0, overrideAccess: true,
  })
  const lineups = lineupsRes.docs as any[]
  const missing = matches.filter((m) => lineups.filter((l) => String(typeof l.match === 'object' ? l.match?.id : l.match) === String(m.id)).length < 2)

  if (missing.length === 0) return <p style={{ margin: 0, fontSize: 13, opacity: 0.7 }}>All active KPL/WPL/Kenya Cup matches have lineups.</p>

  return (
    <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13 }}>
      {missing.map((m) => {
        const home = typeof m.homeTeam === 'object' ? m.homeTeam?.name : 'Home';
        const away = typeof m.awayTeam === 'object' ? m.awayTeam?.name : 'Away';
        const comp = typeof m.competition === 'object' ? m.competition?.name : 'Comp';
        return (
          <li key={m.id} style={{ padding: '4px 0' }}>
            <span style={{ opacity: 0.6, fontSize: 11, marginRight: 6 }}>[{comp}]</span>
            <Link href={`/Kaskazini/collections/matches/${m.id}`} style={{ textDecoration: 'underline' }}>{home} vs {away}</Link>
            <span style={{ opacity: 0.6, marginLeft: 8, fontSize: 11 }}>({m.status})</span>
          </li>
        )
      })}
    </ul>
  )
}