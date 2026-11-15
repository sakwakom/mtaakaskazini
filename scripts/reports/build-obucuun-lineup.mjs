import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const TARGET_DATE = '2026-11-08'
const TEAM_NAME = 'Obucuun Border FC'
const OPPONENT_NAME = 'Gucha Youth'

const GK_NAME = 'Tobias Ikapolok'
const STARTERS_NAMES = [
  'Isaac Etyang (Derrick)', 'Okadapau Erasmus (Aggogo)', 'Okello Imulla (Van Dijk)', 
  'Ibrahim', 'Daniel Etyang (Toto)', 'Issa', 'Derrick Hamya', 'Raymond Otieno', 
  'Lucky Owana (Musamali)', 'Hassan Ndifuna'
]
const SUBS_NAMES = [
  'Sayid Akech (Saddam)', 'Saidi', 'Joseph Mwenyi', 'Billy Barasa', 'Teddy Osikol', 
  'Ivan Ocholit', 'Joel Olakitar'
]

const cleanName = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

async function main() {
  console.log(APPLY ? '=== BUILDING OBUCUUN LINEUP ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  // 1. Find the Match
  const startOfDay = `${TARGET_DATE}T00:00:00+03:00`
  const endOfDay = `${TARGET_DATE}T23:59:59.999+03:00`
  
  const matches = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { kickoff: { greater_than_equal: startOfDay } },
        { kickoff: { less_than_equal: endOfDay } },
        { or: [
          { home: { like: TEAM_NAME } },
          { away: { like: TEAM_NAME } }
        ]}
      ]
    },
    depth: 1,
    limit: 1
  })

  const match = matches.docs[0]
  if (!match) {
    console.error(`❌ Could not find match for ${TEAM_NAME} on ${TARGET_DATE}`)
    process.exit(1)
  }

  // Determine Side (Home or Away)
  const isHome = cleanName(match.home).includes(cleanName(TEAM_NAME))
  const side = isHome ? 'home' : 'away'
  const teamId = isHome ? (typeof match.homeTeam === 'object' ? match.homeTeam.id : match.homeTeam) : (typeof match.awayTeam === 'object' ? match.awayTeam.id : match.awayTeam)

  console.log(`Found Match: ${match.label || match.id}`)
  console.log(`Team: ${TEAM_NAME} is playing ${side.toUpperCase()}\n`)

  // 2. Fetch the Squad
  const squadRes = await payload.find({
    collection: 'squad-players',
    where: { team: { equals: teamId } },
    limit: 100,
    depth: 0
  })
  const squad = squadRes.docs

  // 3. Resolve Names to IDs
  const getPlayerId = (name) => {
    const c = cleanName(name)
    let p = squad.find(x => cleanName(x.name) === c)
    if (p) return p.id
    
    const lastName = c.split(' ').pop()
    if (lastName.length > 2) {
      p = squad.find(x => cleanName(x.name).split(' ').includes(lastName))
      if (p) return p.id
    }
    return null
  }

  const gkId = getPlayerId(GK_NAME)
  const starterIds = STARTERS_NAMES.map(getPlayerId)
  const subIds = SUBS_NAMES.map(getPlayerId)

  // Validate everything mapped correctly
  if (!gkId || starterIds.includes(null) || subIds.includes(null)) {
    console.error('❌ Some players from the list could not be found in the squad.')
    if (!gkId) console.log(`   Missing GK: ${GK_NAME}`)
    STARTERS_NAMES.forEach((n, i) => { if (!starterIds[i]) console.log(`   Missing Starter: ${n}`) })
    SUBS_NAMES.forEach((n, i) => { if (!subIds[i]) console.log(`   Missing Sub: ${n}`) })
    process.exit(1)
  }

  // 4. Create or Update Lineup
  const lineupData = {
    match: match.id,
    side: side,
    goalkeeper: gkId,
    starting: starterIds.map(id => ({ player: id })),
    substitutes: subIds.map(id => ({ player: id })),
    complete: true
  }

  const existingLineup = await payload.find({
    collection: 'lineups',
    where: { and: [{ match: { equals: match.id } }, { side: { equals: side } }] },
    limit: 1
  })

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
    console.log(`[DRY] Would ${existingLineup.docs.length > 0 ? 'update' : 'create'} lineup.`)
    console.log(`   GK: ${GK_NAME}`)
    console.log(`   Starters: ${STARTERS_NAMES.length}`)
    console.log(`   Subs: ${SUBS_NAMES.length}`)
    console.log(`   Status: Complete`)
  }
}

main().catch(e => { console.error(e); process.exit(1) })