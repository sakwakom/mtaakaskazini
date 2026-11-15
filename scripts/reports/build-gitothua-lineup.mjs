import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const TARGET_DATE = '2026-11-14'
const TEAM_NAME = 'Gitothua'
const OPPONENT_NAME = 'FC 105 Starlets'

// 1. PASTE THE PLAYER NAMES HERE (First player will be GK)
const PLAYERS = [
  // Starting XI
  'Nerea Randa',          // <-- GK
  'Mary Otieno',
  'Melisa Ogola',
  'Grace Nganyi',
  'Christine Lumwaji',
  'Candy Oracha',
  'Damaris Ogelo',
  'Faridah Mumbe',
  'Cynthia Nelima',
  'Emma Otieno',
  'Justinar Katumbi',
  // Substitutes
  'Sheila Kwamboka',
  'Lucy Kagege',
  'Lydia Ng\'ang\'a',
  'Bathzebah Mong\'ina',
  'Abdi Naima',
  'Naomi Juma',
  'Faith Khasoa'
]

const cleanName = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

async function main() {
  console.log(APPLY ? '=== BUILDING GITOTHUA FC LINEUP ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  if (PLAYERS.length === 0) {
    console.log('❌ Please paste the player names into the PLAYERS array first.')
    process.exit(0)
  }

  // 1. Find Teams
  const getTeam = async (name) => {
    const res = await payload.find({ collection: 'teams', where: { name: { like: name } }, limit: 1, depth: 0 })
    if (res.docs.length > 0) return res.docs[0]
    console.error(`❌ Team "${name}" not found.`)
    process.exit(1)
  }

  const team = await getTeam(TEAM_NAME)
  const opponent = await getTeam(OPPONENT_NAME)
  console.log(`Teams: ${team.name} vs ${opponent.name}`)

  // 2. Find Match
  const startOfDay = `${TARGET_DATE}T00:00:00+03:00`
  const endOfDay = `${TARGET_DATE}T23:59:59.999+03:00`
  
  const matches = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { kickoff: { greater_than_equal: startOfDay } },
        { kickoff: { less_than_equal: endOfDay } },
        { or: [
          { and: [{ homeTeam: { equals: team.id } }, { awayTeam: { equals: opponent.id } }] },
          { and: [{ homeTeam: { equals: opponent.id } }, { awayTeam: { equals: team.id } }] }
        ]}
      ]
    },
    depth: 1,
    limit: 1
  })

  const match = matches.docs[0]
  if (!match) {
    console.error(`❌ Match ${team.name} vs ${opponent.name} on ${TARGET_DATE} not found.`)
    process.exit(1)
  }

  const isHome = typeof match.homeTeam === 'object' ? match.homeTeam.id === team.id : match.homeTeam === team.id
  const side = isHome ? 'home' : 'away'
  console.log(`Found Match: ${match.label || match.id} (${team.name} is ${side.toUpperCase()})\n`)

  // 3. Process Squad (Create missing players)
  console.log(`--- Checking Squad for ${team.name} ---`)
  const squadIds = []
  
  for (let i = 0; i < PLAYERS.length; i++) {
    const name = PLAYERS[i].trim()
    const position = i === 0 ? 'GK' : null // First player is GK
    
    const existing = await payload.find({
      collection: 'squad-players',
      where: { and: [{ team: { equals: team.id } }, { name: { equals: name } }] },
      limit: 1
    })

    let playerDoc = existing.docs[0]
    
    if (playerDoc) {
      console.log(`   ⏭️ ${name} already in squad.`)
    } else {
      console.log(`   + Creating ${name} (Pos: ${position || 'null'})`)
      if (APPLY) {
        playerDoc = await payload.create({
          collection: 'squad-players',
          data: {
            name,
            team: team.id,
            position,
            nationality: 'Kenyan',
            gender: 'female'
          },
          overrideAccess: true
        })
      } else {
        playerDoc = { id: -1 }
      }
    }
    squadIds.push({ name, id: playerDoc ? playerDoc.id : -1 })
  }

  // 4. Build Lineup
  console.log(`\n--- Building Lineup ---`)
  if (squadIds.length > 0) {
    const existingLineup = await payload.find({
      collection: 'lineups',
      where: { and: [{ match: { equals: match.id } }, { side: { equals: side } }] },
      limit: 1
    })

    const gkId = squadIds[0].id
    const starterIds = squadIds.slice(1, 11).map(p => p.id)
    const subIds = squadIds.slice(11).map(p => p.id)

    const lineupData = {
      match: match.id,
      side: side,
      goalkeeper: gkId,
      starting: starterIds.map(id => ({ player: id })),
      substitutes: subIds.map(id => ({ player: id })),
      complete: true
    }

    if (APPLY) {
      if (existingLineup.docs.length > 0) {
        await payload.update({
          collection: 'lineups',
          id: existingLineup.docs[0].id,
          data: lineupData,
          overrideAccess: true,
          context: { skipLineupCopy: true }
        })
        console.log(`✅ Updated existing lineup (ID: ${existingLineup.docs[0].id})`)
      } else {
        const newLineup = await payload.create({
          collection: 'lineups',
          data: lineupData,
          overrideAccess: true,
          context: { skipLineupCopy: true }
        })
        console.log(`✅ Created new lineup (ID: ${newLineup.id})`)
      }
    } else {
      console.log(`[DRY] Would ${existingLineup.docs.length > 0 ? 'update' : 'create'} lineup:`)
      console.log(`   GK: ${PLAYERS[0]}`)
      console.log(`   Starters: ${starterIds.length}`)
      console.log(`   Subs: ${subIds.length}`)
    }
  }

  console.log(`\n=== SUMMARY ===`)
  console.log(`Run with --apply to write changes.`)
}

main().catch(e => { console.error(e); process.exit(1) })