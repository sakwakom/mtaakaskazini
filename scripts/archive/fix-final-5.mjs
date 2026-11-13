import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'
import { COUNTY_OPTIONS } from '../../src/lib/counties.ts'

const payload = await getPayload({ config })

// Helper to find the exact string from the app's options
const getCounty = (search) => {
  const found = COUNTY_OPTIONS.find((c) => {
    const val = typeof c === 'string' ? c : c.value
    return val.toLowerCase().includes(search.toLowerCase())
  })
  if (!found) throw new Error(`County ${search} not found in options`)
  return typeof found === 'string' ? found : found.value
}

const taita = getCounty('Taita')
const trans = getCounty('Trans')

console.log(`Using exact counties: Taita="${taita}", Trans="${trans}"`)

const failedStadiums = [
  { name: 'Alexander Sports Complex Stadium', county: taita, location: 'Voi / Teita Sisal', ownership: 'private', authorityType: 'private-owner', privateOwnerType: 'corporate', managingAuthority: 'Teita Sisal Estate', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Teita+Sisal+Estate+Mwatate' },
  { name: 'Kitale Primary School', county: trans, location: 'Kitale', ownership: 'public', authorityType: 'public-school', managingAuthority: 'Kitale Primary School', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Kitale+Primary+School' },
  { name: 'Ndura Sports Complex', county: trans, location: 'Kitale', ownership: 'private', authorityType: 'private-owner', privateOwnerType: 'corporate', managingAuthority: 'Ndura Sports Trust', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Ndura+Sports+Complex+Kitale' },
  { name: 'St. Joseph\'s Girls Grounds', county: trans, location: 'Kitale', ownership: 'public', authorityType: 'public-school', managingAuthority: 'St. Joseph\'s Girls High School Kitale', mapUrl: 'https://www.google.com/maps/search/?api=1&query=St+Josephs+Girls+Kitale' },
  { name: 'Wundanyi Stadium', county: taita, location: 'Wundanyi', ownership: 'public', authorityType: 'county-government', authorityCounty: taita, managingAuthority: 'Taita Taveta County Government', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Wundanyi+Stadium+Taita+Taveta' }
]

async function run() {
  console.log(`Starting final fix for ${failedStadiums.length} failed stadiums...`)
  let created = 0, updated = 0, errors = 0

  for (const s of failedStadiums) {
    try {
      const existing = await payload.find({
        collection: 'stadiums',
        where: { name: { equals: s.name } },
        limit: 1,
      })

      if (existing.docs.length > 0) {
        await payload.update({
          collection: 'stadiums',
          id: existing.docs[0].id,
          data: s,
          overrideAccess: true,
          context: { skipHooks: true }
        })
        console.log(`✅ Updated: ${s.name}`)
        updated++
      } else {
        await payload.create({
          collection: 'stadiums',
          data: s,
          overrideAccess: true,
          context: { skipHooks: true }
        })
        console.log(`✨ Created: ${s.name}`)
        created++
      }
    } catch (err) {
      console.error(`❌ Still failing for ${s.name}:`, err.message)
      errors++
    }
  }

  console.log(`\n🎉 Done! Created ${created}, Updated ${updated}, Errors ${errors}.`)
  process.exit(0)
}

run()
