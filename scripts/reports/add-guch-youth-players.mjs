import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const PLAYERS = [
  'Wantiko Junior', // <-- First player is set as GK
  // PASTE THE REST OF THE PLAYER NAMES HERE:
  // 'Player Name 2',
  // 'Player Name 3',
  // 'Player Name 4',
]

async function main() {
  console.log(APPLY ? '=== APPLYING GUCH YOUTH PLAYERS ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  const teams = await payload.find({
    collection: 'teams',
    where: { name: { like: 'Guch Youth' } },
    limit: 1,
    depth: 0,
  })

  const team = teams.docs[0]
  if (!team) {
    console.error('❌ Guch Youth not found in Teams.')
    process.exit(1)
  }
  console.log(`Found Team: ${team.name} (ID: ${team.id})\n`)

  let createdCount = 0
  let skippedCount = 0

  for (let i = 0; i < PLAYERS.length; i++) {
    const name = PLAYERS[i].trim()
    
    // Check if player already exists in this team to avoid duplicates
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
          gender: 'male',
          // shirtNumber is ignored
        },
        overrideAccess: true,
      })
      console.log(`✅ Created ${name} ${position ? `[${position}]` : ''}`)
    } else {
      console.log(`[DRY] Would create ${name} ${position ? `[${position}]` : ''}`)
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