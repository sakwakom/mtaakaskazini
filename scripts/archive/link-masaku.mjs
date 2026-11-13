import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

async function run() {
  // 1. Find the team
  const teamRes = await payload.find({ collection: 'teams', where: { name: { equals: 'Masaku Rugby' } } })
  const team = teamRes.docs[0]
  if (!team) { console.error('❌ Masaku Rugby not found in DB.'); process.exit(1) }

  // 2. Find the remaining stadium
  // We search for "Machakos" or "Kenyatta" to find whatever name you left it as
  const stRes = await payload.find({
    collection: 'stadiums',
    where: {
      or: [
        { name: { like: 'Machakos' } },
        { name: { like: 'Kenyatta' } }
      ]
    },
    limit: 10
  })
  
  if (stRes.docs.length === 0) {
    console.error('❌ No stadium containing "Machakos" or "Kenyatta" found. Did you delete both?')
    process.exit(1)
  }

  // Pick the first one found
  const stadium = stRes.docs[0]
  console.log(`Found team:    ${team.name} (id=${team.id})`)
  console.log(`Found stadium: ${stadium.name} (id=${stadium.id})`)

  // 3. Check if already linked
  const currentHomeTeams = (stadium.homeTeams || []).map(t => typeof t === 'object' ? t.id : t)
  if (currentHomeTeams.includes(team.id)) {
    console.log('\n✓ Team is already linked to this stadium. Nothing to do.')
    return
  }

  // 4. Link them
  console.log(`\nLinking ${team.name} to ${stadium.name}...`)
  try {
    await payload.update({
      collection: 'stadiums',
      id: stadium.id,
      data: { homeTeams: [...currentHomeTeams, team.id] },
      overrideAccess: true,
      context: { skipHooks: true }
    })
    console.log('✓ SUCCESS: Team added to homeTeams.')
  } catch (err) {
    console.error(`✗ FAILED: ${err.message}`)
    if (err.data?.errors) console.error(JSON.stringify(err.data.errors, null, 2))
  }
}
run().catch(e => { console.error(e); process.exit(1) })