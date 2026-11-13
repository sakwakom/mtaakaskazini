import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

// 1. Initialize Payload (this establishes the correct DB connection)
const payload = await getPayload({ config })
console.log('Connected to DB via Payload. Running single SQL query...')

const query = `
  UPDATE squad_players
  SET display_label = CASE
    WHEN shirt_number IS NOT NULL THEN name || ' (#' || shirt_number || ')'
    ELSE name
  END
`

// 2. Run the raw SQL directly through Payload's connection
const res = await payload.db.pool.query(query)
console.log(`✅ Instantly updated ${res.rowCount} players!`)

process.exit(0)
