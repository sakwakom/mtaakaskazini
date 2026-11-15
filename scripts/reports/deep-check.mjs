import 'dotenv/config'
import pg from 'pg'
const { Client } = pg

console.log('\n🔍 ENV CHECK')
console.log('  NODE_ENV:', process.env.NODE_ENV || '(not set)')
console.log('  DATABASE_URL host:', process.env.DATABASE_URL?.split('@')[1]?.split('/')[0])
console.log('  DATABASE_URL port:', process.env.DATABASE_URL?.split('@')[1]?.split('/')[0]?.split(':')[1])

const c = new Client({ connectionString: process.env.DATABASE_URL })
await c.connect()

const sp = await c.query('SHOW search_path')
console.log('\n🔍 SESSION INFO')
console.log('  search_path:', sp.rows[0].search_path)

const cs = await c.query('SELECT current_schema(), current_database(), current_user')
console.log('  current_schema:', cs.rows[0].current_schema)
console.log('  current_database:', cs.rows[0].current_database)
console.log('  current_user:', cs.rows[0].current_user)

const ts = await c.query(`
  SELECT table_schema, table_name 
  FROM information_schema.tables 
  WHERE table_name = 'competitions_entries'
`)
console.log('\n🔍 TABLE LOCATION')
ts.rows.forEach(r => console.log(`  Schema: ${r.table_schema} | Table: ${r.table_name}`))

console.log('\n🔍 DIRECT COUNT TEST')
try {
  const cnt = await c.query('SELECT COUNT(*) FROM competitions_entries')
  console.log('  ✅ SELECT COUNT(*) works:', cnt.rows[0].count, 'rows')
} catch (e) {
  console.log('  ❌ SELECT COUNT(*) failed:', e.message)
}

await c.end()