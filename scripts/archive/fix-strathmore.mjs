import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

async function run() {
  console.log('Fixing Strathmore Stadium...')
  
  const existing = await payload.find({ collection: 'stadiums', where: { name: { equals: 'Strathmore University Sports Complex' } } })
  
  if (existing.docs.length > 0) {
    console.log('Already exists, skipping.')
    process.exit(0)
  }

  await payload.create({
    collection: 'stadiums',
    data: {
      name: 'Strathmore University Sports Complex',
      location: 'Madaraka Estate, Nairobi',
      constituency: 'Langata',
      county: 'Nairobi',
      ownership: 'private',
      authorityType: 'private-owner', // Fixed: using private-owner instead of private-school
      privateOwnerType: 'school',
      managingAuthority: 'Strathmore University',
      mapUrl: 'https://www.google.com/maps/search/?api=1&query=Strathmore+University+Sports+Complex'
    },
    overrideAccess: true,
    context: { skipHooks: true }
  })
  console.log('✅ Created Strathmore University Sports Complex')
  process.exit(0)
}
run()
