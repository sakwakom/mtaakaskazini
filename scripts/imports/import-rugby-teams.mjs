import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

const teamsToImport = [
  { name: 'Daystar Falcons', county: 'Machakos' },
  { name: 'Eagles Rugby Club', county: 'Nairobi' },
  { name: 'Egerton Wasps', county: 'Nakuru' },
  { name: 'EldoPoly Community', county: 'Uasin Gishu' },
  { name: 'Eldoret RFC', county: 'Uasin Gishu' },
  { name: 'Impala RFC', county: 'Nairobi' },
  { name: 'JKUAT Cougars', county: 'Kiambu' },
  { name: 'Kabarak University', county: 'Nakuru' },
  { name: 'Kabras RFC', county: 'Kakamega' },
  { name: 'Kabete Stallions', county: 'Kiambu' },
  { name: 'KCB Rugby Club', county: 'Nairobi' },
  { name: 'Kenya Harlequins', county: 'Nairobi' },
  { name: 'KITI Institute', county: 'Nakuru' },
  { name: 'Kitale National Polytechnic', county: 'Trans Nzoia' },
  { name: 'KU Blakblad', county: 'Nairobi' },
  { name: 'Makueni Ravens RFC', county: 'Makueni' },
  { name: 'Masaku Rugby Club', county: 'Machakos' },
  { name: 'Menengai Oilers', county: 'Nakuru' },
  { name: 'Moi University', county: 'Uasin Gishu' },
  { name: 'Molo RFC', county: 'Nakuru' },
  { name: 'Mwamba RFC', county: 'Nairobi' },
  { name: 'Nakuru RFC', county: 'Nakuru' },
  { name: 'Nandi Bears', county: 'Nandi' },
  { name: 'Ngong Warriors', county: 'Kajiado' },
  { name: 'Nondescripts RFC', county: 'Nairobi' },
  { name: 'Northern Suburbs', county: 'Nairobi' },
  { name: 'NYS Scorpions', county: 'Nakuru' },
  { name: 'Olive Rugby Club', county: 'Nakuru' },
  { name: 'Ravine Rugby', county: 'Baringo' },
  { name: "Rift Valley Nat'l Polytechnic", county: 'Nakuru' },
  { name: 'Rongai Morans', county: 'Kajiado' },
  { name: 'Rugby on the Road', county: 'Nairobi' },
  { name: 'Stingers Rugby', county: 'Nairobi' },
  { name: 'Stormers Rugby', county: 'Nairobi' },
  { name: 'Strathmore Leos', county: 'Nairobi' },
  { name: 'Swara Rugby', county: 'Nairobi' },
  { name: 'University of Kabianga', county: 'Kericho' },
  { name: 'UoE Trojans', county: 'Uasin Gishu' }
]

console.log('Fetching Rugby Sport ID...')
// Using like: 'rugby' in case you have it named "Rugby 15s" or similar
const sportRes = await payload.find({ collection: 'sports', where: { name: { like: 'Rugby' } } })
const sportId = sportRes.docs[0]?.id

if (!sportId) {
  console.error('❌ Rugby sport not found in database. Please create a "Rugby" sport first.')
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
        gender: 'men',
        county: team.county || undefined,
        country: 'Kenya',
        sport: sportId,
        active: true
      },
    })
    console.log(`✅ Created: ${team.name}`)
    created++
  } catch (err) {
    console.error(`❌ Failed: ${team.name}`, err)
  }
}

console.log(`\n🎉 Done! Created ${created} rugby teams, skipped ${skipped} existing ones.`)
console.log(`Note: You will need to upload the Team Logos manually in the admin panel.`)
process.exit(0)
