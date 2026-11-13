import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

async function run() {
  console.log('Finding matches with the old name "Kenya Police"...')
  
  const matches = await payload.find({
    collection: 'matches',
    where: {
      or: [
        { home: { equals: 'Kenya Police' } },
        { away: { equals: 'Kenya Police' } }
      ]
    },
    limit: 1000,
    overrideAccess: true,
  })

  console.log(`Found ${matches.docs.length} matches to update.`)

  for (const m of matches.docs) {
    const updateData = {} // <-- FIXED: Removed the ': any' here
    
    if (m.home === 'Kenya Police') updateData.home = 'Police FC'
    if (m.away === 'Kenya Police') updateData.away = 'Police FC'

    await payload.update({
      collection: 'matches',
      id: m.id,
      data: updateData,
      overrideAccess: true,
      context: { skipHooks: true }
    })
    console.log(`✅ Updated Match ID: ${m.id}`)
  }

  console.log('🎉 Done! The table will now correctly combine all 7 matches under "Police FC".')
  process.exit(0)
}

run()
