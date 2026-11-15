import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const TARGET_DATE = '2026-11-08'
const TEAM_NAME = 'Lions FC' // Or Vihiga United, depending on how it's saved in your DB
const OPPONENT_NAME = 'Vihiga United'

const STARTING_XI = [
  { name: 'Evans Onyango', shirt: 13, position: 'GK' },
  { name: 'Paul Okeyo', shirt: 2 },
  { name: 'Amos Wabwile', shirt: 77 },
  { name: 'Jongkuch Aru', shirt: 25 },
  { name: 'Anthony Ambani', shirt: 33 },
  { name: 'Rodgers Ogola', shirt: 5 },
  { name: 'Martin Simidi', shirt: 12 },
  { name: 'Eugene Kola', shirt: 22 },
  { name: 'Salim Wafula', shirt: 27 },
  { name: 'Fred Mungai', shirt: 17 },
  { name: 'Abdurahman Mango', shirt: 10 }
]

const SUBS = [
  { name: 'Evans Onunga', shirt: null },
  { name: 'Innocent Omengo', shirt: null },
  { name: 'Castro Otieno', shirt: null },
  { name: 'Austine Otieno', shirt: null },
  { name: 'Bill Osiya', shirt: null },
  { name: 'Shaban Farouk', shirt: null },
  { name: 'David Kuir', shirt: null }
]

const cleanName = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

async function main() {
  console.log(APPLY ? '=== BUILDING LIONS FC MATCH & LINEUP ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  // 1. Find Competition
  const comps = await payload.find({ collection: 'competitions', where: { name: { like: 'FKF Division One' } }, limit: 1, depth: 0 })
  const comp = comps.docs[0]
  if (!comp) { console.error('❌ FKF Division One competition not found.'); process.exit(1) }

  // 2. Find Teams
  const getTeam = async (name) => {
    let res = await payload.find({ collection: 'teams', where: { name: { like: name } }, limit: 1, depth: 0 })
    if (res.docs.length > 0) return res.docs[0]
    
    // Fallback for Lions FC just in case it's saved as Vihiga United
    if (name === 'Lions FC') {
      res = await payload.find({ collection: 'teams', where: { name: { like: 'Vihiga United' } }, limit: 1, depth: 0 })
      if (res.docs.length > 0) return res.docs[0]
    }
    
    console.error(`❌ Team "${name}" not found.`)
    process.exit(1)
  }

  const team = await getTeam(TEAM_NAME)
  const opponent = await getTeam(OPPONENT_NAME)
  
  if (team.id === opponent.id) {
    console.error(`❌ Error: Team and Opponent are the same record. Please check the names.`)
    process.exit(1)
  }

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
    console.error(`❌ Match ${team.name} vs ${opponent.name} on ${TARGET_DATE} not found.`)
    process.exit(1)
  }

  const isHome = typeof match.homeTeam === 'object' ? match.homeTeam.id === team.id : match.homeTeam === team.id
  const side = isHome ? 'home' : 'away'
  console.log(`Found Match: ${match.label || match.id} (${team.name} is ${side.toUpperCase()})\n`)

  // 4. Process Squad (Create or Update)
  console.log(`--- Updating Squad for ${team.name} ---`)
  const squadIds = []
  
  const processPlayer = async (p) => {
    const existing = await payload.find({
      collection: 'squad-players',
      where: { and: [{ team: { equals: team.id } }, { name: { equals: p.name } }] },
      limit: 1
    })

    let playerDoc = existing.docs[0]
    
    if (playerDoc) {
      if (playerDoc.shirtNumber !== p.shirt || (p.position && playerDoc.position !== p.position)) {
        console.log(`   ~ Updating ${p.name} (Shirt: ${p.shirt || 'null'}, Pos: ${p.position || 'null'})`)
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
      console.log(`   + Creating ${p.name} (Shirt: ${p.shirt || 'null'})`)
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
      console.log(`   GK: ${STARTING_XI[0].name}`)
      console.log(`   Starters: ${starterIds.length}`)
      console.log(`   Subs: ${subIds.length}`)
    }
  }

  console.log(`\n=== SUMMARY ===`)
  console.log(`Run with --apply to write changes.`)
}

main().catch(e => { console.error(e); process.exit(1) })