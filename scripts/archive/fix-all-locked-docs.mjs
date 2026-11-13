import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })
const client = payload.db.pool
const tableName = 'payload_locked_documents_rels'

try {
  console.log(`Scanning for missing columns in ${tableName}...`)
  
  // 1. Get all existing columns in the database table
  const res = await client.query(`
    SELECT column_name 
    FROM information_schema.columns 
    WHERE table_name = '${tableName}';
  `)
  const existingCols = res.rows.map(r => r.column_name)

  // 2. Get all collections from your Payload config
  const collections = payload.config.collections.map(c => c.slug)

  // 3. Find missing columns and add them
  let added = 0
  for (const slug of collections) {
    // Convert slug (e.g. 'sponsorship-deals') to column name (e.g. 'sponsorship_deals_id')
    const colName = `${slug.replace(/-/g, '_')}_id`
    
    if (!existingCols.includes(colName)) {
      console.log(`❌ Missing column found: ${colName}. Adding it...`)
      await client.query(`ALTER TABLE "${tableName}" ADD COLUMN IF NOT EXISTS "${colName}" integer;`)
      added++
    }
  }

  if (added > 0) {
    console.log(`\n✅ Successfully added ${added} missing columns!`)
  } else {
    console.log(`\n✅ All collection columns already exist in the database!`)
  }

} catch (e) {
  console.error('❌ Failed to update table:', e)
}
process.exit(0)
