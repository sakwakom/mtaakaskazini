import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

async function main() {
  console.log('--- 1. Checking Match 146 (Ulinzi Stars v Tusker FC) ---')
  const match = await payload.findByID({ collection: 'matches', id: 146, depth: 0 }).catch(() => null)
  if (!match) { console.log('❌ Match 146 not found'); return }
  console.log(`Match Label: ${match.label}`)
  console.log(`Home Team ID: ${match.homeTeam} (Expected: Ulinzi Stars)`)
  console.log(`Away Team ID: ${match.awayTeam}`)

  console.log('\n--- 2. Checking Player "Joseph" ---')
  const players = await payload.find({
    collection: 'squad-players',
    where: {
      or: [
        { name: { like: 'Joseph' } },
        { name: { like: 'Muriuki' } },
        { name: { like: 'Mwangi' } }
      ]
    },
    depth: 1
  })
  
  if (players.docs.length === 0) {
    console.log('❌ No players found with those names.')
  } else {
    for (const p of players.docs) {
      const teamName = typeof p.team === 'object' ? p.team?.name : p.team
      console.log(`Name: "${p.name}" | ID: ${p.id} | Team: ${teamName} | TeamID: ${typeof p.team === 'object' ? p.team?.id : p.team} | Position: ${p.position}`)
    }
  }

  console.log('\n--- 3. Checking Existing Lineup ---')
  const lineups = await payload.find({
    collection: 'lineups',
    where: {
      and: [
        { match: { equals: 146 } },
        { side: { equals: 'home' } }
      ]
    },
    depth: 0
  })
  
  if (lineups.docs.length > 0) {
    const l = lineups.docs[0]
    console.log(`Lineup ID: ${l.id}`)
    console.log(`GK: ${typeof l.goalkeeper === 'object' ? l.goalkeeper?.id : l.goalkeeper}`)
    console.log(`Starting IDs: ${l.starting?.map((s) => typeof s.player === 'object' ? s.player?.id : s.player).join(', ')}`)
    console.log(`Sub IDs: ${l.substitutes?.map((s) => typeof s.player === 'object' ? s.player?.id : s.player).join(', ')}`)
  } else {
    console.log('No home lineup exists yet.')
  }
}

main().catch(e => { console.error(e); process.exit(1) })