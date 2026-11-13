import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })
console.log('Updating null locations in stadiums...')

// Raw SQL to update the null values
await payload.db.pool.query(`UPDATE stadiums SET location = 'Unknown' WHERE location IS NULL`)

console.log('✅ Fixed null values in stadiums.location!')
process.exit(0)
