import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

const stadiumsToImport = [
  {
    name: 'RFUEA Ground',
    location: 'Ngong Road, Nairobi',
    constituency: 'Kibra',
    county: 'Nairobi',
    ownership: 'private',
    authorityType: 'private-owner',
    privateOwnerType: 'sports-club',
    managingAuthority: 'Rugby Football Union of East Africa (RFUEA)',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=RFUEA+Ground+Nairobi'
  },
  {
    name: 'Ngong Racecourse',
    location: 'Ngong Road, Nairobi',
    constituency: 'Dagoretti South',
    county: 'Nairobi',
    ownership: 'private',
    authorityType: 'private-owner',
    privateOwnerType: 'corporate',
    managingAuthority: 'Jockey Club of Kenya',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Ngong+Racecourse+Nairobi'
  },
  {
    name: 'Strathmore University Sports Complex',
    location: 'Madaraka Estate, Nairobi',
    constituency: 'Langata',
    county: 'Nairobi',
    ownership: 'private',
    authorityType: 'private-school',
    privateOwnerType: 'school',
    managingAuthority: 'Strathmore University',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Strathmore+University+Sports+Complex'
  },
  {
    name: 'Impala Club',
    location: 'Ngong Road, Nairobi',
    constituency: 'Kibra',
    county: 'Nairobi',
    ownership: 'private',
    authorityType: 'private-owner',
    privateOwnerType: 'sports-club',
    managingAuthority: 'Impala Club',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Impala+Club+Nairobi'
  },
  {
    name: 'Goan Institute',
    location: 'Juja Road, Pangani',
    constituency: 'Starehe',
    county: 'Nairobi',
    ownership: 'private',
    authorityType: 'private-owner',
    privateOwnerType: 'sports-club',
    managingAuthority: 'Goan Institute',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Goan+Institute+Nairobi'
  },
  {
    name: 'Kenyatta University Main Campus Grounds',
    location: 'Kahawa, Nairobi',
    constituency: 'Roysambu',
    county: 'Nairobi',
    ownership: 'public',
    authorityType: 'public-school',
    managingAuthority: 'Kenyatta University',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Kenyatta+University+Grounds'
  },
  {
    name: 'JKUAT Grounds',
    location: 'Juja, Kiambu County',
    constituency: 'Juja',
    county: 'Kiambu',
    ownership: 'public',
    authorityType: 'public-school',
    managingAuthority: 'JKUAT',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=JKUAT+Grounds'
  },
  {
    name: 'Nakuru Athletic Club Grounds',
    location: 'Nakuru City, Nakuru County',
    constituency: 'Nakuru Town East',
    county: 'Nakuru',
    ownership: 'private',
    authorityType: 'private-owner',
    privateOwnerType: 'sports-club',
    managingAuthority: 'Nakuru Athletic Club',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Nakuru+Athletic+Club'
  },
  {
    name: 'Nakuru ASK Showground',
    location: 'Nakuru City, Nakuru County',
    constituency: 'Nakuru Town East',
    county: 'Nakuru',
    ownership: 'public',
    authorityType: 'government-body',
    managingAuthority: 'Agricultural Society of Kenya (ASK)',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Nakuru+ASK+Showground'
  },
  {
    name: 'Kakamega ASK Showground (Bull Ring)',
    location: 'Kakamega Town, Kakamega County',
    constituency: 'Lurambi',
    county: 'Kakamega',
    ownership: 'public',
    authorityType: 'government-body',
    managingAuthority: 'Agricultural Society of Kenya (ASK)',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Kakamega+ASK+Showground'
  }
]

async function run() {
  console.log(`Starting import for ${stadiumsToImport.length} stadiums...`)
  let created = 0, skipped = 0, errors = 0

  for (const s of stadiumsToImport) {
    try {
      // Find if the stadium already exists by exact name
      const existing = await payload.find({
        collection: 'stadiums',
        where: { name: { equals: s.name } },
        limit: 1,
      })

      if (existing.docs.length > 0) {
        console.log(`⏭️ Skipped (exists): ${s.name}`)
        skipped++
      } else {
        await payload.create({
          collection: 'stadiums',
          data: s,
          overrideAccess: true,
          context: { skipHooks: true } // Skip the auto-county hook so it doesn't conflict
        })
        console.log(`✅ Created: ${s.name}`)
        created++
      }
    } catch (err) {
      console.error(`❌ Failed for ${s.name}:`, err.message)
      errors++
    }
  }

  console.log(`\n🎉 Done! Created ${created}, Skipped ${skipped}, Errors ${errors}.`)
  process.exit(0)
}

run()
