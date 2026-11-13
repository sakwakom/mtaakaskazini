import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })
const client = payload.db.pool

try {
  console.log('Manually creating indexes to speed up queries...')
  
  const query = `
    CREATE INDEX IF NOT EXISTS "matches_competition_idx" ON "matches" ("competition_id");
    CREATE INDEX IF NOT EXISTS "matches_status_idx" ON "matches" ("status");
    CREATE INDEX IF NOT EXISTS "matches_kickoff_idx" ON "matches" ("kickoff");
  `

  await client.query(query)
  console.log('✅ Successfully added performance indexes to the database!')
} catch (e) {
  console.error('❌ Failed to create indexes:', e)
}
process.exit(0)
