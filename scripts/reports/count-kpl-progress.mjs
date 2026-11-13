import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

async function main() {
  // 1. Find the KPL Competition
  const compRes = await payload.find({
    collection: 'competitions',
    where: { name: { like: 'Kenya Premier League' } },
    limit: 1
  })
  const comp = compRes.docs[0]
  if (!comp) {
    console.error('❌ Kenya Premier League not found')
    process.exit(1)
  }

  // 2. Fetch ALL KPL matches (depth 1 to get team IDs and Names)
  const matchesRes = await payload.find({
    collection: 'matches',
    where: { competition: { equals: comp.id } },
    limit: 2000,
    depth: 1,
    sort: 'kickoff'
  })
  
  const matches = matchesRes.docs

  // 3. Extract all teams that have played or are scheduled to play
  const teamMap = new Map()
  const matchMap = new Map()

  for (const m of matches) {
    matchMap.set(m.id, m)
    
    const hId = typeof m.homeTeam === 'object' ? m.homeTeam?.id : m.homeTeam
    const hName = typeof m.homeTeam === 'object' ? m.homeTeam?.name : m.home
    const aId = typeof m.awayTeam === 'object' ? m.awayTeam?.id : m.awayTeam
    const aName = typeof m.awayTeam === 'object' ? m.awayTeam?.name : m.away

    if (hId && !teamMap.has(hId)) teamMap.set(hId, { name: hName, lineups: 0 })
    if (aId && !teamMap.has(aId)) teamMap.set(aId, { name: aName, lineups: 0 })
  }

  // 4. Fetch all lineups for these matches
  const lineupsRes = await payload.find({
    collection: 'lineups',
    where: { match: { in: matches.map(m => m.id) } },
    limit: 2000,
    depth: 0
  })
  const lineups = lineupsRes.docs

  // 5. Count lineups per team
  for (const l of lineups) {
    const mId = typeof l.match === 'object' ? l.match.id : l.match
    const match = matchMap.get(mId)
    if (!match) continue

    const teamId = l.side === 'home' 
      ? (typeof match.homeTeam === 'object' ? match.homeTeam?.id : match.homeTeam)
      : (typeof match.awayTeam === 'object' ? match.awayTeam?.id : match.awayTeam)

    if (teamMap.has(teamId)) {
      teamMap.get(teamId).lineups++
    }
  }

  // 6. Calculate stats
  const total = matches.length
  let finished = 0, scheduled = 0, live = 0, postponed = 0
  const byRound = new Map()

  for (const m of matches) {
    if (m.status === 'finished') finished++
    else if (m.status === 'scheduled') scheduled++
    else if (m.status === 'live' || m.status === 'halftime') live++
    else if (m.status === 'postponed') postponed++

    const round = m.round || 'Unknown Round'
    if (!byRound.has(round)) byRound.set(round, { total: 0, finished: 0 })
    const r = byRound.get(round)
    r.total++
    if (m.status === 'finished') r.finished++
  }

  let teamsWithNoLineups = 0
  let teamsWithSomeLineups = 0
  const emptyTeams = []

  for (const [id, t] of teamMap.entries()) {
    if (t.lineups === 0) {
      teamsWithNoLineups++
      emptyTeams.push(t.name)
    } else {
      teamsWithSomeLineups++
    }
  }

  // 7. Print summary
  console.log('=== KPL 2026/27 SEASON PROGRESS ===\n')
  console.log(`Total Fixtures Scheduled: ${total}`)
  console.log(`✅ Played (Finished):     ${finished}`)
  console.log(`⏳ Upcoming (Scheduled):  ${scheduled}`)
  console.log(`🔴 Currently Live:        ${live}`)
  console.log(`⏸️ Postponed:             ${postponed}`)
  
  const pct = total > 0 ? Math.round((finished / total) * 100) : 0
  console.log(`\nSeason Completion:        ${pct}%\n`)

  console.log('=== LINEUP SUBMISSION STATUS ===')
  console.log(`Total KPL Teams:          ${teamMap.size}`)
  console.log(`Teams with >0 Lineups:    ${teamsWithSomeLineups}`)
  console.log(`Teams with 0 Lineups:     ${teamsWithNoLineups}`)
  
  if (emptyTeams.length > 0) {
    console.log(`\n❌ Teams with NO LINEUPS AT ALL (${emptyTeams.length}):`)
    // Sort alphabetically for easier reading
    emptyTeams.sort().forEach(t => console.log(`   - ${t}`))
  }

  console.log('\n=== BREAKDOWN BY GAMEWEEK ===')
  const sortedRounds = [...byRound.entries()].sort((a, b) => {
    return a[0].localeCompare(b[0], undefined, { numeric: true, sensitivity: 'base' })
  })

  for (const [round, data] of sortedRounds) {
    const isDone = data.finished === data.total
    const icon = isDone ? '✅' : '⏳'
    console.log(`${icon} ${round.padEnd(15)} : ${data.finished} / ${data.total} played`)
  }
}

main().catch(e => { console.error(e); process.exit(1) })