import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const TARGET_DATE = '2026-11-08'
const HOME_TEAM_NAME = 'Gucha Youth'
const AWAY_TEAM_NAME = 'Obucuun Border FC'

// 1. GUCHA YOUTH PLAYERS (Wantiko Junior is GK)
const GUCHA_PLAYERS = [
  'Wantiko Junior',
  'Emmanuel Juma',
  'Dishon Ogachi',
  'Brian Soita',
  'Emmanuel Arende',
  'Patrick Obonyo',
  'Issa Shadrack',
  'Joshua Mose',
  'Brandon Travis',
  'Derrick Nyabwari',
  'Bromic Otieno',
  'Victor Mirieri',
  'Donald Maganiko',
  'Yasin Muyomba',
  'John Omwancha',
  'Muhammad Ochieng',
  'Brian Odhiambo',
  'Darius Ototo',
  'Amure Willy',
  'Osumo Brian'
]

// 2. OBUCUUN BORDER FC PLAYERS (Tobias Ikapolok is GK)
const OBUCUUN_PLAYERS = [
  'Tobias Ikapolok',
  'Isaac Etyang (Derrick)',
  'Okadapau Erasmus (Aggogo)',
  'Okello Imulla (Van Dijk)',
  'Ibrahim',
  'Daniel Etyang (Toto)',
  'Issa',
  'Derrick Hamya',
  'Raymond Otieno',
  'Lucky Owana (Musamali)',
  'Hassan Ndifuna',
  'Sayid Akech (Saddam)',
  'Saidi',
  'Joseph Mwenyi',
  'Billy Barasa',
  'Teddy Osikol',
  'Ivan Ocholit',
  'Joel Olakitar'
]

async function main() {
  console.log(APPLY ? '=== APPLYING MATCH & LINEUPS ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  // 1. Find Competition
  const comps = await payload.find({ collection: 'competitions', where: { name: { like: 'FKF Division One' } }, limit: 1, depth: 0 })
  const comp = comps.docs[0]
  if (!comp) { console.error('❌ FKF Division One competition not found.'); process.exit(1) }

  // 2. Find or Create Teams
  const getTeam = async (name) => {
    const res = await payload.find({ collection: 'teams', where: { name: { like: name } }, limit: 1, depth: 0 })
    if (res.docs.length > 0) return res.docs[0]
    
    console.log(`   + Creating Team: ${name}`)
    if (APPLY) {
      return await payload.create({
        collection: 'teams',
        data: { name, sport: comp.sport, gender: 'men' },
        overrideAccess: true
      })
    }
    return { id: -1, name }
  }

  const homeTeam = await getTeam(HOME_TEAM_NAME)
  const awayTeam = await getTeam(AWAY_TEAM_NAME)
  console.log(`Teams: ${homeTeam.name} (ID: ${homeTeam.id}) vs ${awayTeam.name} (ID: ${awayTeam.id})`)

  // 3. Find a Stadium (Fallback to first available if 'Unknown' doesn't exist)
  const stadiums = await payload.find({ collection: 'stadiums', limit: 1 })
  const stadium = stadiums.docs[0] || { id: -1, name: 'Unknown' }
  console.log(`Using Stadium: ${stadium.name} (ID: ${stadium.id})`)

  // 4. Find or Create Match
  const startOfDay = `${TARGET_DATE}T00:00:00+03:00`
  const endOfDay = `${TARGET_DATE}T23:59:59.999+03:00`
  const existingMatch = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { kickoff: { greater_than_equal: startOfDay } },
        { kickoff: { less_than_equal: endOfDay } },
        { or: [
          { and: [{ homeTeam: { equals: homeTeam.id } }, { awayTeam: { equals: awayTeam.id } }] },
          { and: [{ homeTeam: { equals: awayTeam.id } }, { awayTeam: { equals: homeTeam.id } }] }
        ]}
      ]
    }
  })

  let match = existingMatch.docs[0]
  if (!match) {
    console.log(`\n+ Creating Match: ${homeTeam.name} vs ${awayTeam.name} on ${TARGET_DATE}`)
    if (APPLY) {
      match = await payload.create({
        collection: 'matches',
        data: {
          competition: comp.id,
          homeTeam: homeTeam.id,
          awayTeam: awayTeam.id,
          home: homeTeam.name,
          away: awayTeam.name,
          kickoff: `${TARGET_DATE}T15:00:00+03:00`, // Default time
          stadium: stadium.id,
          status: 'scheduled',
          sport: comp.sport
        },
        context: { skipStadiumCheck: true, skipClashCheck: true, skipDraftLineups: true }
      })
    } else {
      match = { id: -1 }
    }
  } else {
    console.log(`\n✅ Found existing Match: ${match.label || match.id}`)
  }

  // 5. Process Squad & Lineups
  const processSide = async (team, side, playerNames) => {
    console.log(`\n--- Processing ${side.toUpperCase()} side: ${team.name} ---`)
    
    // A. Create Squad Players
    const squadIds = []
    for (let i = 0; i < playerNames.length; i++) {
      const name = playerNames[i].trim()
      const position = i === 0 ? 'GK' : null // First player is GK
      
      const existing = await payload.find({
        collection: 'squad-players',
        where: { and: [{ team: { equals: team.id } }, { name: { equals: name } }] },
        limit: 1
      })
      
      let p = existing.docs[0]
      if (!p) {
        console.log(`   + Creating player: ${name}`)
        if (APPLY) {
          p = await payload.create({
            collection: 'squad-players',
            data: { name, team: team.id, position, nationality: 'Kenyan', gender: 'male' },
            overrideAccess: true
          })
        } else {
          p = { id: -1 }
        }
      }
      squadIds.push(p.id)
    }

    // B. Create Lineup
    if (squadIds.length > 0) {
      const existingLineup = await payload.find({
        collection: 'lineups',
        where: { and: [{ match: { equals: match.id } }, { side: { equals: side } }] },
        limit: 1
      })

      if (existingLineup.docs.length === 0) {
        console.log(`   + Creating Lineup for ${team.name} (${squadIds.length} players)`)
        if (APPLY && match.id !== -1) {
          const gkId = squadIds[0]
          const startingIds = squadIds.slice(1, 11) // Max 10 outfield starters
          const subIds = squadIds.slice(11)       // Remaining go to subs

          await payload.create({
            collection: 'lineups',
            data: {
              match: match.id,
              side: side,
              goalkeeper: gkId,
              starting: startingIds.map(id => ({ player: id })),
              substitutes: subIds.map(id => ({ player: id })),
              complete: true
            },
            overrideAccess: true,
            context: { skipLineupCopy: true }
          })
          console.log(`   ✅ Lineup created successfully.`)
        }
      } else {
        console.log(`   ⏭️ Lineup already exists for ${team.name}.`)
      }
    }
  }

  await processSide(homeTeam, 'home', GUCHA_PLAYERS)
  await processSide(awayTeam, 'away', OBUCUUN_PLAYERS)

  console.log(`\n=== SUMMARY ===`)
  console.log(`Run with --apply to write changes.`)
}

main().catch(e => { console.error(e); process.exit(1) })