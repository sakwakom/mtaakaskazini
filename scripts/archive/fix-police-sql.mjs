import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

async function run() {
  console.log('Updating matches via raw SQL to bypass hooks and timeouts...')
  
  try {
    const res1 = await payload.db.pool.query(`
      UPDATE "matches" SET "home" = 'Police FC' WHERE "home" = 'Kenya Police';
    `)
    const res2 = await payload.db.pool.query(`
      UPDATE "matches" SET "away" = 'Police FC' WHERE "away" = 'Kenya Police';
    `)
    
    console.log(`✅ Updated ${res1.rowCount} home matches and ${res2.rowCount} away matches.`)
    console.log('🎉 Done! The table will now correctly combine all matches under "Police FC".')
  } catch (err) {
    console.error('❌ Failed:', err)
  }
  
  process.exit(0)
}

run()
