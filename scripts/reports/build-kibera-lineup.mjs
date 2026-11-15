import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

// Extracted from the poster
const STARTING_NUMBERS = [
  66, 5, 12, 28, 4, 38, 26, 15, 11, 6, 14
]

const SUB_NAMES = [
  'Lucy Kisaga',
  'Christine Adhiambo',
  'Joy Christine',
  'Janet Muli',
  'Swaumu Nanjala',
  'Monica Nakamu',
  'Naomi Ongachi',
  'Fanis Kwamboka',
  'Robi Mohere'
]

const cleanName = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

async function main() {
  console.log(APPLY ? '=== BUILDING KIBERA SOCCER WOMEN LINEUP ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  // 1. Find Kibera Soccer WOMEN (Avoiding the men's team)
  const allKibera = await payload.find({ collection: 'teams', where: { name: { like: 'Kibera' } }, limit: 10, depth: 0 })
  const kiberaWomen = allKibera.docs.find(t => t.gender === 'women' || cleanName(t.name).includes('women'))
  
  if (!kiberaWomen) {
    console.error('❌ Could not find Kibera Soccer Women in the Teams collection.')
    process.exit(1)
  }
  console.log(`Found Team: ${kiberaWomen.name} (ID: ${kiberaWomen.id})`)

  // 2. Find Police Bullets
  const policeRes = await payload.find({ collection: 'teams', where: { name: { like: 'Police Bullets' } }, limit: 1, depth: 0 })
  const police = policeRes.docs[0]
  if (!police) {
    console.error('❌ Could not find Police Bullets.')
    process.exit(1)
  }

  // 3. Find the Match (Ignoring status/date)
  const matches = await payload.find({
    collection: 'matches',
    where: {
      or: [
        { and: [{ homeTeam: { equals: police.id } }, { awayTeam: { equals: kiberaWomen.id } }] },
        { and: [{ homeTeam: { equals: kiberaWomen.id } }, { awayTeam: { equals: police.id } }] }
      ]
    },
    sort: '-kickoff',
    depth: 0,
    limit: 1
  })

  const match = matches.docs[0]
  if (!match) { 
    console.error('❌ Match between Police Bullets and Kibera Soccer Women not found.'); 
    process.exit(1) 
  }

  const isHome = String(match.homeTeam) === String(kiberaWomen.id)
  const side = isHome ? 'home' : 'away'
  console.log(`Found Match: ${match.label || match.id} (Status: ${match.status})`)
  console.log(`Kibera is playing ${side.toUpperCase()}\n`)

  // 4. Fetch Kibera Squad
  const squad = (await payload.find({ collection: 'squad-players', where: { team: { equals: kiberaWomen.id } }, limit: 100 })).docs

  console.log(`--- Processing KIBERA SQUAD ---`)
  
  const startersFound = []
  const subsFound = []

  // 5. Process Starters (Match by Shirt Number ONLY)
  console.log(`Starters (by shirt number):`)
  for (const num of STARTING_NUMBERS) {
    const p = squad.find(x => x.shirtNumber === num)
    if (p) {
      console.log(`   ✅ #${num} -> ${p.name}`)
      startersFound.push(p.id)
    } else {
      console.log(`   ❌ #${num} not found in squad. Skipping.`)
    }
  }

  // 6. Process Subs (Match by Name ONLY)
  console.log(`\nSubs (by name):`)
  for (const name of SUB_NAMES) {
    const target = cleanName(name)
    const p = squad.find(x => cleanName(x.name) === target || cleanName(x.name).includes(target))
    if (p) {
      console.log(`   ✅ "${name}" -> ${p.name}`)
      subsFound.push(p.id)
    } else {
      console.log(`   ❌ "${name}" not found in squad. Skipping.`)
    }
  }

  // 7. Build Lineup
  console.log(`\n--- Building Lineup ---`)
  if (startersFound.length === 0) {
    console.log(`   ⚠️ No starters found. Cannot build lineup.`)
    process.exit(0)
  }

  const existingLineup = await payload.find({
    collection: 'lineups',
    where: { and: [{ match: { equals: match.id } }, { side: { equals: side } }] },
    limit: 1
  })

  const gkId = startersFound[0]
  const outfieldIds = startersFound.slice(1, 11)
  
  // Set complete to true only if we have 11 starters and at least 1 sub
  const isComplete = (startersFound.length === 11 && subsFound.length >= 1)

  const lineupData = {
    match: match.id,
    side: side,
    goalkeeper: gkId,
    starting: outfieldIds.map(id => ({ player: id })),
    substitutes: subsFound.map(id => ({ player: id })),
    complete: isComplete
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
      console.log(`   ✅ Updated existing lineup (ID: ${existingLineup.docs[0].id}) - Complete: ${isComplete}`)
    } else {
      const newL = await payload.create({
        collection: 'lineups',
        data: lineupData,
        overrideAccess: true,
        context: { skipLineupCopy: true }
      })
      console.log(`   ✅ Created new lineup (ID: ${newL.id}) - Complete: ${isComplete}`)
    }
  } else {
    console.log(`   [DRY] Would ${existingLineup.docs.length > 0 ? 'update' : 'create'} lineup. Complete: ${isComplete}`)
  }

  console.log(`\n=== SUMMARY ===`)
  console.log(`Run with --apply to write changes.`)
}

main().catch(e => { console.error(e); process.exit(1) })