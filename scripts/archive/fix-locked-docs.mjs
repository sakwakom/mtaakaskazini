import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })
const client = payload.db.pool

try {
  console.log('Fixing missing startups_id column in payload_locked_documents_rels...')
  
  const query = `
    -- Add the missing column
    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "startups_id" integer;
  `

  await client.query(query)
  console.log('✅ Successfully added the missing startups_id column!')
  
} catch (e) {
  console.error('❌ Failed to add column:', e)
}
process.exit(0)
