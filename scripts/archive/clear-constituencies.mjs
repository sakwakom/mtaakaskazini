import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

await payload.db.pool.query(`
  UPDATE "stadiums" 
  SET "constituency" = NULL 
  WHERE "name" IN ('Alexander Sports Complex Stadium', 'Kitale Primary School', 'St. Joseph''s Girls Grounds');
`)

console.log('✅ Cleared constituencies so the hook won''t overwrite your manual county selections!')
process.exit(0)
