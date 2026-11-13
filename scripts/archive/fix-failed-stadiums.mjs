import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

const failedStadiums = [
  { name: 'Alexander Sports Complex Stadium', county: 'Taita-Taveta', constituency: 'Mwatate', location: 'Voi / Teita Sisal', ownership: 'private', authorityType: 'private-owner', privateOwnerType: 'corporate', managingAuthority: 'Teita Sisal Estate', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Teita+Sisal+Estate+Mwatate' },
  { name: 'GEMS Cambridge International School', county: 'Kiambu', constituency: 'Ruiru', location: 'Tatu City / Ruiru', ownership: 'private', authorityType: 'private-owner', privateOwnerType: 'school', managingAuthority: 'GEMS Cambridge International School', mapUrl: 'https://www.google.com/maps/search/?api=1&query=GEMS+Cambridge+International+School+Nairobi' },
  { name: 'Kiriti Stadium', county: 'Nyeri', constituency: 'Mukurweini', location: 'Mukurweini', ownership: 'public', authorityType: 'county-government', authorityCounty: 'Nyeri', managingAuthority: 'Nyeri County Government', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Kiriti+Stadium+Mukurweini' },
  { name: 'Kitale Primary School', county: 'Trans-Nzoia', constituency: 'Saboti', location: 'Kitale', ownership: 'public', authorityType: 'public-school', managingAuthority: 'Kitale Primary School', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Kitale+Primary+School' },
  { name: 'M-PESA Foundation Academy Grounds', county: 'Kiambu', constituency: 'Thika Town', location: 'Mangu / Thika', ownership: 'private', authorityType: 'private-owner', privateOwnerType: 'school', managingAuthority: 'M-PESA Foundation Academy', mapUrl: 'https://www.google.com/maps/search/?api=1&query=MPESA+Foundation+Academy' },
  { name: 'Moi Air Base', county: 'Nairobi', constituency: 'Embakasi East', location: 'Eastleigh / Airbase', ownership: 'public', authorityType: 'government-body', managingAuthority: 'Kenya Defence Forces (KDF)', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Moi+Air+Base+Nairobi' },
  { name: 'Nairobi Men\'s Prisons Grounds', county: 'Nairobi', constituency: 'Makadara', location: 'Industrial Area', ownership: 'public', authorityType: 'government-body', managingAuthority: 'Kenya Prisons Service', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Nairobi+West+Prisons+Grounds' },
  { name: 'Ndura Sports Complex', county: 'Trans-Nzoia', constituency: 'Kiminini', location: 'Kitale', ownership: 'private', authorityType: 'private-owner', privateOwnerType: 'corporate', managingAuthority: 'Ndura Sports Trust', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Ndura+Sports+Complex+Kitale' },
  { name: 'Nyayo Stadium', county: 'Nairobi', constituency: 'Langata', location: 'Langata / Mombasa Rd', ownership: 'public', authorityType: 'national-government', managingAuthority: 'Sports Kenya', capacity: 30000, hireCost: 40600, mapUrl: 'https://www.google.com/maps/search/?api=1&query=Nyayo+National+Stadium+Nairobi' },
  { name: 'Police Sacco Stadium', county: 'Nairobi', constituency: 'Langata', location: 'South C', ownership: 'private', authorityType: 'private-owner', privateOwnerType: 'corporate', managingAuthority: 'Kenya Police Sacco', hireCost: 50000, mapUrl: 'https://www.google.com/maps/search/?api=1&query=Police+Sacco+Stadium+Nairobi' },
  { name: 'Radar Grounds', county: 'Machakos', constituency: 'Mavoko', location: 'Athi River', ownership: 'private', authorityType: 'private-owner', privateOwnerType: 'other', managingAuthority: 'Private Management', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Radar+Grounds+Athi+River' },
  { name: 'St. Joseph\'s Girls Grounds', county: 'Trans-Nzoia', constituency: 'Saboti', location: 'Kitale', ownership: 'public', authorityType: 'public-school', managingAuthority: 'St. Joseph\'s Girls High School Kitale', mapUrl: 'https://www.google.com/maps/search/?api=1&query=St+Josephs+Girls+Kitale' },
  { name: 'TUK Sports Center (South C)', county: 'Nairobi', constituency: 'Langata', location: 'South C', ownership: 'public', authorityType: 'public-school', managingAuthority: 'Technical University of Kenya', mapUrl: 'https://www.google.com/maps/search/?api=1&query=TUK+Sports+Center+Nairobi' },
  { name: 'Ulinzi Sports Complex', county: 'Nairobi', constituency: 'Langata', location: 'Langata', ownership: 'public', authorityType: 'government-body', managingAuthority: 'Kenya Defence Forces (KDF)', hireCost: 40000, mapUrl: 'https://www.google.com/maps/search/?api=1&query=Ulinzi+Sports+Complex+Langata' },
  { name: 'Wundanyi Stadium', county: 'Taita-Taveta', constituency: 'Mwatate', location: 'Wundanyi', ownership: 'public', authorityType: 'county-government', authorityCounty: 'Taita-Taveta', managingAuthority: 'Taita Taveta County Government', mapUrl: 'https://www.google.com/maps/search/?api=1&query=Wundanyi+Stadium+Taita+Taveta' }
]

async function run() {
  console.log(`Starting fix for ${failedStadiums.length} failed stadiums...`)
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
