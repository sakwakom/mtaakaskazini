import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

async function run() {
  // Defaults to 2026-11-21 (Gameweek 1) if no date provided
  const targetDate = process.argv[2] || '2026-11-21' 
  console.log(`=== MATCHDAY SQUAD DUMP FOR: ${targetDate} ===\n`)

  const matchesRes = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { kickoff: { greater_than_equal: `${targetDate}T00:00:00+03:00` } },
        { kickoff: { less_than_equal: `${targetDate}T23:59:59+03:00` } },
      ]
    },
    depth: 1, // Need homeTeam and awayTeam names
    limit: 50,
    sort: 'kickoff'
  })

  if (!matchesRes.docs.length) {
    console.log(`No matches found for ${targetDate}.`)
    return
  }

  for (const m of matchesRes.docs) {
    const comp = typeof m.competition === 'object' ? m.competition.name : 'Unknown'
    const time = new Date(m.kickoff).toLocaleTimeString('en-GB', { timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit' })
    
    console.log(`\n═══════════════════════════════════════════════════════`)
    console.log(` MATCH ID: ${m.id} | ${time} | ${comp}`)
    console.log(` ${m.home} (ID: ${typeof m.homeTeam === 'object' ? m.homeTeam?.id : m.homeTeam}) vs ${m.away} (ID: ${typeof m.awayTeam === 'object' ? m.awayTeam?.id : m.awayTeam})`)
    console.log(`═══════════════════════════════════════════════════════`)

    // Helper to print squad
    const printSquad = async (teamId, teamName, side) => {
      if (!teamId) {
        console.log(`\n[${side.toUpperCase()}] ${teamName} (No team ID linked on match)`)
        return
      }
      console.log(`\n[${side.toUpperCase()}] ${teamName}`)
      
      const squadRes = await payload.find({
        collection: 'squad-players',
        where: { team: { equals: teamId } },
        limit: 100,
        sort: 'name'
      })

      if (!squadRes.docs.length) {
        console.log(`  (No players currently in squad)`)
      } else {
        for (const p of squadRes.docs) {
          const pos = p.position ? `[${p.position}]` : '[--]'
          console.log(`  ID: ${String(p.id).padEnd(4)} | ${pos.padEnd(5)} | ${p.name}`)
        }
      }
    }

    const homeId = typeof m.homeTeam === 'object' ? m.homeTeam?.id : m.homeTeam
    const awayId = typeof m.awayTeam === 'object' ? m.awayTeam?.id : m.awayTeam

    await printSquad(homeId, m.home, 'home')
    await printSquad(awayId, m.away, 'away')
  }

  console.log(`\n=== DONE ===`)
}
run().catch(e => { console.error(e); process.exit(1) })