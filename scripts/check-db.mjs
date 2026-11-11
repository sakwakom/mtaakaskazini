import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config.ts'

const payload = await getPayload({ config })
const client = payload.db.pool

try {
  console.log('Fetching current columns for the "stadiums" table...')
  
  const res = await client.query(`
    SELECT column_name 
    FROM information_schema.columns 
    WHERE table_name = 'stadiums';
  `)
  
  const cols = res.rows.map(r => r.column_name)
  console.log('\n=== ACTUAL COLUMNS IN DATABASE ===')
  console.log(cols.join(', '))
  console.log('==================================\n')

  if (!cols.includes('location')) {
    console.log('❌ The "location" column is STILL missing. Forcing it now...')
    await client.query(`ALTER TABLE "stadiums" ADD COLUMN "location" varchar DEFAULT 'Unknown';`)
    console.log('✅ Forced addition complete.')
  } else {
    console.log('✅ The "location" column actually exists in the database!')
    console.log('The error is likely a Next.js cache issue.')
  }

} catch (e) {
  console.error('❌ Error connecting to database:', e)
}
process.exit(0)
