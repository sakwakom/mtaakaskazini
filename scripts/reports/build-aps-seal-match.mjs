import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const TARGET_DATE = '2026-11-08'
const TEAM_NAME = 'APS Seal'
const OPPONENT_NAME = 'Suna West'

const STARTING_XI = [
  { name: 'Maxwell Masibo', shirt: 1, position: 'GK' },
  { name: 'Tendeni Brian', shirt: 15 },
  { name: 'Polycap Litinyu', shirt: 16 },
  { name: 'Kelvin David', shirt: 7 },
  { name: 'Musundi Alvine', shirt: 5 },
  { name: 'Noah Osundwa', shirt: 20 },
  { name: 'Harun Netia', shirt: 11 },
  { name: 'Yusuf Bakari', shirt: 6 },
  { name: 'Lubengu Derrick', shirt: 10 },
  { name: 'Ogembo Steven', shirt: 19 },
  { name: 'Ngaira Benjamin', shirt: 25 }
]

const SUBS = [
  { name: 'Brian Otieno', shirt: 13 },
  { name: 'Caleb Shitialo', shirt: 24 },
  { name: 'Mark Mackenzie', shirt: 18 },
  { name: 'Silas Muyuka', shirt: 3 },
  { name: 'Baya Samson', shirt: 9 },
  { name: 'Rashid Issa', shirt: 23 },
  { name: 'Khayesi Benjamin', shirt: 8 },
  { name: 'Ian Webere', shirt: 22 },
  { name: 'George Liseche', shirt: 14 }
]

const cleanName = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

async function main() {
  console.log(APPLY ? '=== BUILDING APS SEAL MATCH & LINEUP ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  // 1. Find Competition
  const comps = await payload.find({ collection: 'competitions', where: { name: { like: 'FKF Division One' } }, limit: 1, depth: 0 })
  const comp = comps.docs[0]
  if (!comp) { console.error('❌ FKF Division One competition not found.'); process.exit(1) }

  // 2. Find Teams
  const getTeam = async (name) => {
    const res = await payload.find({ collection: 'teams', where: { name: { like: name } }, limit: 1, depth: 0 })
    if (res.docs.length > 0) return res.docs[0]
    console.error(`❌ Team "${name}" not found.`)
    process.exit(1)
  }

  const team = await getTeam(TEAM_NAME)
  const opponent = await getTeam(OPPONENT_NAME)
  console.log(`Teams: ${team.name} vs ${opponent.name}`)

  // 3. Find Match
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
    console.error(`❌ Match ${TEAM_NAME} vs ${OPPONENT_NAME} on ${TARGET_DATE} not found.`)
    process.exit(1)
  }

  const isHome = typeof match.homeTeam === 'object' ? match.homeTeam.id === team.id : match.homeTeam === team.id
  const side = isHome ? 'home' : 'away'
  console.log(`Found Match: ${match.label || match.id} (APS Seal is ${side.toUpperCase()})\n`)

  // 4. Process Squad (Create or Update)
  console.log(`--- Updating Squad for ${TEAM_NAME} ---`)
  const squadIds = []
  
  const processPlayer = async (p) => {
    const existing = await payload.find({
      collection: 'squad-players',
      where: { and: [{ team: { equals: team.id } }, { name: { equals: p.name } }] },
      limit: 1
    })

    let playerDoc = existing.docs[0]
    
    if (playerDoc) {
      // If player exists, ensure shirt number and position are correct
      if (playerDoc.shirtNumber !== p.shirt || (p.position && playerDoc.position !== p.position)) {
        console.log(`   ~ Updating ${p.name} (Shirt: ${p.shirt}, Pos: ${p.position || 'null'})`)
        if (APPLY) {
          await payload.update({
            collection: 'squad-players',
            id: playerDoc.id,
            data: { shirtNumber: p.shirt, position: p.position || null },
            overrideAccess: true
          })
        }
      } else {
        console.log(`   ⏭️ ${p.name} is already up to date.`)
      }
    } else {
      // If player doesn't exist, create them
      console.log(`   + Creating ${p.name} (Shirt: ${p.shirt})`)
      if (APPLY) {
        playerDoc = await payload.create({
          collection: 'squad-players',
          data: {
            name: p.name,
            team: team.id,
            shirtNumber: p.shirt,
            position: p.position || null,
            nationality: 'Kenyan',
            gender: 'male'
          },
          overrideAccess: true
        })
      }
    }
    squadIds.push({ name: p.name, id: playerDoc ? playerDoc.id : -1 })
  }

  // Process Starting XI then Subs
  for (const p of STARTING_XI) await processPlayer(p)
  for (const p of SUBS) await processPlayer(p)

  // 5. Build Lineup
  console.log(`\n--- Building Lineup ---`)
  if (squadIds.length > 0) {
    const existingLineup = await payload.find({
      collection: 'lineups',
      where: { and: [{ match: { equals: match.id } }, { side: { equals: side } }] },
      limit: 1
    })

    const gkId = squadIds[0].id // First player in XI is Maxwell (GK)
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
      console.log(`   GK: Maxwell Masibo`)
      console.log(`   Starters: 10`)
      console.log(`   Subs: 9`)
    }
  }

  console.log(`\n=== SUMMARY ===`)
  console.log(`Run with --apply to write changes.`)
}

main().catch(e => { console.error(e); process.exit(1) })