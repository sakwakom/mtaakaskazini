import 'dotenv/config'
import pg from 'pg'

const { Client } = pg
const c = new Client({ connectionString: process.env.DATABASE_URL })
await c.connect()

console.log('\n🔍 Searching for tables matching "competition"...\n')

const tables = await c.query(`
  SELECT table_name 
  FROM information_schema.tables 
  WHERE table_schema = 'public' AND table_name ILIKE '%competition%'
  ORDER BY table_name
`)

if (tables.rows.length === 0) {
  console.log('❌ No tables matching "competition" found at all!')
} else {
  tables.rows.forEach(r => console.log(`  ✅ ${r.table_name}`))
}

console.log('\n🔍 Checking if migration 20261115_101239_add_competition_entries is in payload_migrations...\n')
const mig = await c.query(`
  SELECT name, batch, created_at 
  FROM payload_migrations 
  WHERE name LIKE '%competition_entries%'
`)
console.log(JSON.stringify(mig.rows, null, 2))

await c.end()