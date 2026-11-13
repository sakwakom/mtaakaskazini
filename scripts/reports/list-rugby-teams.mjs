import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

async function run() {
  console.log('Fetching Rugby Sport ID...')
  const sportRes = await payload.find({ collection: 'sports', where: { name: { like: 'Rugby' } } })
  const sportId = sportRes.docs[0]?.id

  if (!sportId) {
    console.error('❌ Rugby sport not found in database.')
    process.exit(1)
  }

  console.log('Fetching Rugby Teams...\n')
  const teamsRes = await payload.find({
    collection: 'teams',
    where: { sport: { equals: sportId } },
    limit: 1000,
    sort: 'name',
    depth: 0, // Don't fetch relationships to keep it fast
  })

  const teams = teamsRes.docs

  console.log(`=== FOUND ${teams.length} RUGBY TEAMS ===\n`)
  
  // Print readable table
  teams.forEach(t => {
    const gender = t.gender === 'women' ? 'Women' : 'Men  '
    const county = t.county ? t.county.padEnd(15) : 'Unknown        '
    console.log(`${t.name.padEnd(30)} | ${gender} | ${county}`)
  })

  console.log(`\n=== JS ARRAY FORMAT (For future scripts) ===\n`)
  console.log(teams.map(t => `  { name: '${t.name.replace(/'/g, "\\'")}', gender: '${t.gender}', county: '${t.county || ''}' },`).join('\n'))

  process.exit(0)
}

run()
