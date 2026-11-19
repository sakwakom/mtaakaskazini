import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

// --- DATA FROM GRAPHIC ---
const STARTING_XI = [
  { shirt: 31, name: 'Richard Thomas' },   // GK
  { shirt: 14, name: 'Brian Kaya' },
  { shirt: 12, name: 'Nickson Khisa' },
  { shirt: 4, name: 'Daryl Odhiambo' },
  { shirt: 28, name: 'Byron Odhiambo' },
  { shirt: 8, name: 'Kelly Oketch' },
  { shirt: 18, name: 'Patrick Muli' },
  { shirt: 16, name: 'Kennedy Ruth' },
  { shirt: 29, name: 'Wyclife Jaoko' },
  { shirt: 23, name: 'Rua Ray' },
  { shirt: 26, name: 'Elijah Mwanzia' }
]

const SUBS = [
  { shirt: 1, name: 'Elix Otieno' },
  { shirt: 13, name: 'Clinton Makori' },
  { shirt: 24, name: 'Collins Odawa' },
  { shirt: 25, name: 'Simon Nyangoto' },
  { shirt: 5, name: 'Erick Ujiji' },
  { shirt: 7, name: 'Brevick Odiaga' },
  { shirt: 6, name: 'Melvin Shilisia' },
  { shirt: 27, name: 'Masoud Selemani' },
  { shirt: 19, name: 'Cliff Kasuti' }
]

const cleanName = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

async function main() {
  console.log(APPLY ? '=== BUILDING KAPA FC LINEUP (vs Royal Fresh) ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  // 1. Find Team
  const teams = await payload.find({ 
    collection: 'teams', 
    where: { name: { like: 'KAPA' } }, 
    limit: 5, 
    depth: 0 
  })
  const team = teams.docs[0]
  
  if (!team) {
    console.error('❌ Could not find KAPA FC.')
    process.exit(1)
  }
  console.log(`Found Team: ${team.name} (ID: ${team.id})`)

  // 2. Find Match
  const matches = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { label: { like: 'KAPA' } },
        { label: { like: 'Royal Fresh' } }
      ]
    },
    sort: '-kickoff',
    depth: 1,
    limit: 1
  })

  const match = matches.docs[0]
  if (!match) {
    console.error('❌ Match not found (Royal Fresh vs KAPA).')
    process.exit(1)
  }

  const isHome = String(match.homeTeam) === String(team.id) || (typeof match.homeTeam === 'object' && match.homeTeam.id === team.id)
  const side = isHome ? 'home' : 'away'
  
  console.log(`Found Match: ${match.label} (${match.status}) on ${new Date(match.kickoff).toLocaleDateString()}`)
  console.log(`KAPA FC is ${side.toUpperCase()}\n`)

  // 3. Process Squad
  const dbPlayers = (await payload.find({ collection: 'squad-players', where: { team: { equals: team.id } }, limit: 200 })).docs
  const squadIds = []

  const processPlayer = async (p, index, isSub) => {
    // STRICT MATCHING: Shirt number ONLY
    let finalPlayer = dbPlayers.find(x => x.shirtNumber === p.shirt)

    if (finalPlayer) {
      console.log(`   ✅ #${p.shirt} -> DB "${finalPlayer.name}"`)
    } else {
      console.log(`   ➕ Creating: "${p.name}" (#${p.shirt})`)
      if (APPLY) {
        try {
          finalPlayer = await payload.create({
            collection: 'squad-players',
            data: { 
              name: p.name, 
              team: team.id, 
              position: index === 0 && !isSub ? 'GK' : null, 
              nationality: 'Kenyan', 
              gender: 'male',
              shirtNumber: p.shirt 
            },
            overrideAccess: true
          })
          dbPlayers.push(finalPlayer)
        } catch (e) {
          console.log(`      ⚠️ Failed to create: ${e.message}`)
          // If it fails (e.g. duplicate shirt number constraint), try to find the existing player
          finalPlayer = dbPlayers.find(x => x.shirtNumber === p.shirt)
        }
      } else {
        finalPlayer = { id: -1, name: p.name }
      }
    }
    
    if (finalPlayer) {
      squadIds.push(finalPlayer.id)
    }
  }

  console.log(`--- Processing Starting XI ---`)
  for (let i = 0; i < STARTING_XI.length; i++) {
    await processPlayer(STARTING_XI[i], i, false)
  }

  console.log(`\n--- Processing Subs ---`)
  for (let i = 0; i < SUBS.length; i++) {
    await processPlayer(SUBS[i], i + STARTING_XI.length, true)
  }

  // 4. Build Lineup
  console.log(`\n--- Building Lineup ---`)
  const existingLineup = await payload.find({
    collection: 'lineups',
    where: { and: [{ match: { equals: match.id } }, { side: { equals: side } }] },
    limit: 1
  })

  const gkId = squadIds[0]
  const starterIds = squadIds.slice(1, 11)
  const subIds = squadIds.slice(11)

  if (starterIds.includes(-1)) {
    console.log(`   ⚠️ Lineup incomplete (some players failed to create). Skipping save.`)
    process.exit(0)
  }

  const lineupData = {
    match: match.id,
    side: side,
    goalkeeper: gkId,
    starting: starterIds.map(id => ({ player: id })),
    substitutes: subIds.filter(id => id !== -1).map(id => ({ player: id })),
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
      console.log(`   ✅ Updated existing lineup (ID: ${existingLineup.docs[0].id})`)
    } else {
      const newL = await payload.create({
        collection: 'lineups',
        data: lineupData,
        overrideAccess: true,
        context: { skipLineupCopy: true }
      })
      console.log(`   ✅ Created new lineup (ID: ${newL.id})`)
    }
  } else {
    console.log(`   [DRY] Would ${existingLineup.docs.length > 0 ? 'update' : 'create'} lineup.`)
  }

  console.log(`\n=== SUMMARY ===`)
  console.log(`Run with --apply to write changes.`)
}

main().catch(e => { console.error(e); process.exit(1) })