import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

// Data parsed from the lineup graphic
const PLAYERS = [
  { name: 'Laura Omondi', shirt: 18 },
  { name: 'Karen Muhambe', shirt: 16 },
  { name: 'Abigael Njiru', shirt: 26 },
  { name: 'Sharline Atolwa', shirt: 17 },
  { name: 'Juliana Atieno', shirt: 13 },
  { name: 'Kimberly Akinyi', shirt: 12 },
  { name: 'Brenda Awuor', shirt: 6 },
  { name: 'Grace Mumo', shirt: 5 },
  { name: 'Charity Midewa', shirt: 42 },
  { name: 'Himojeen Masalila', shirt: 7 },
  { name: 'Joan Ogola', shirt: 2 },          // <-- Will be skipped
  { name: 'Nancy Kemunto', shirt: null },    // <-- Will be skipped
  { name: 'Beaty Endekhwa', shirt: null },
  { name: 'Shamim Odhiambo', shirt: null },
  { name: 'Beryl Wanjiru', shirt: null },
  { name: 'Venice Wambo', shirt: null },
  { name: 'Ann Wanjiku', shirt: null },
  { name: 'Jecinta Wangare', shirt: null }
]

async function main() {
  console.log(APPLY ? '=== APPLYING PLAYERS ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  const teams = await payload.find({
    collection: 'teams',
    where: { name: { like: 'Madira Soccer' } },
    limit: 1,
    depth: 0,
  })

  const team = teams.docs[0]
  if (!team) {
    console.error('❌ Madira Soccer Assassins FC not found in Teams.')
    process.exit(1)
  }
  console.log(`Found Team: ${team.name} (ID: ${team.id})\n`)

  let createdCount = 0
  let skippedCount = 0

  for (let i = 0; i < PLAYERS.length; i++) {
    const p = PLAYERS[i]
    const name = p.name.trim()
    
    // Rule: Skip Joan Ogola and Nancy Kemunto
    if (name === 'Joan Ogola' || name === 'Nancy Kemunto') {
      console.log(`⏭️ Skipping ${name} (requested)`)
      skippedCount++
      continue
    }

    // Check if player already exists in this team
    const existing = await payload.find({
      collection: 'squad-players',
      where: {
        and: [
          { team: { equals: team.id } },
          { name: { equals: name } }
        ]
      },
      limit: 1
    })

    if (existing.docs.length > 0) {
      console.log(`⏭️ Skipping ${name} (already exists)`)
      skippedCount++
      continue
    }

    // Rule: First player in list = GK, rest = null
    const position = i === 0 ? 'GK' : null

    if (APPLY) {
      await payload.create({
        collection: 'squad-players',
        data: {
          name,
          team: team.id,
          position,
          nationality: 'Kenyan',
          gender: 'female',
          ...(p.shirt ? { shirtNumber: p.shirt } : {})
        },
        overrideAccess: true,
      })
      console.log(`✅ Created ${name} ${p.shirt ? `(#${p.shirt})` : ''} ${position ? `[${position}]` : ''}`)
    } else {
      console.log(`[DRY] Would create ${name} ${p.shirt ? `(#${p.shirt})` : ''} ${position ? `[${position}]` : ''}`)
    }
    createdCount++
  }

  console.log(`\n=== SUMMARY ===`)
  if (APPLY) {
    console.log(`Created: ${createdCount} | Skipped: ${skippedCount}`)
  } else {
    console.log(`Run with --apply to write changes.`)
  }
}

main().catch(e => { console.error(e); process.exit(1) })