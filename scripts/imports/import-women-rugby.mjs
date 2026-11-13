import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

const teamsToImport = [
  { name: 'Kenya Harlequin FC', county: 'Nairobi' },
  { name: 'Jackals Women', county: 'Kakamega' },
  { name: 'Impala Roans', county: 'Nairobi' },
  { name: 'Kiambaa Ladies', county: 'Kiambu' },
  { name: 'Nakuru Ladies', county: 'Nakuru' },
  { name: 'Northern Suburbs Women', county: 'Nairobi' }, // <-- UPDATED
  { name: 'Mwamba Ladies', county: 'Nairobi' },
  { name: 'NYS Ladies', county: 'Nakuru' }
]

console.log('Fetching Rugby Sport ID...')
const sportRes = await payload.find({ collection: 'sports', where: { name: { like: 'Rugby' } } })
const sportId = sportRes.docs[0]?.id

if (!sportId) {
  console.error('❌ Rugby sport not found in database. Please create a Rugby sport first.')
  process.exit(1)
}

let created = 0, skipped = 0;

for (const team of teamsToImport) {
  // Check if team already exists
  const existing = await payload.find({ 
    collection: 'teams', 
    where: { name: { equals: team.name } } 
  })

  if (existing.docs.length > 0) {
    console.log(`⏭️ Skipped (exists): ${team.name}`)
    skipped++
    continue
  }

  // Create the new team
  try {
    await payload.create({
      collection: 'teams',
      data: {
        name: team.name,
        gender: 'women',
        county: team.county || undefined,
        country: 'Kenya',
        sport: sportId,
        active: true
      },
      overrideAccess: true,
      context: { skipHooks: true } // Prevent timeouts
    })
    console.log(`✅ Created: ${team.name}`)
    created++
  } catch (err) {
    console.error(`❌ Failed: ${team.name}`, err)
  }
}

console.log(`\n🎉 Done! Created ${created} women's rugby teams, skipped ${skipped} existing ones.`)
console.log(`Note: You will need to upload the Team Logos manually in the admin panel.`)
process.exit(0)
