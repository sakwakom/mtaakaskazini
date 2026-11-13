import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

async function run() {
  const res = await payload.find({ collection: 'stadiums', limit: 5000, depth: 0 })
  const stadiums = res.docs

  console.log(`=== STADIUM DUPLICATE AUDIT ===`)
  console.log(`Total stadiums loaded: ${stadiums.length}\n`)

  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  
  const byName = new Map()
  const byMap = new Map()

  for (const s of stadiums) {
    const n = norm(s.name)
    if (!byName.has(n)) byName.set(n, [])
    byName.get(n).push(s)

    if (s.mapUrl && s.mapUrl.trim()) {
      const m = s.mapUrl.trim().toLowerCase()
      if (!byMap.has(m)) byMap.set(m, [])
      byMap.get(m).push(s)
    }
  }

  let found = false

  console.log('--- Exact Name Matches (ignoring case & punctuation) ---')
  for (const [n, list] of byName.entries()) {
    if (list.length > 1) {
      found = true
      console.log(`\n⚠ Duplicate Name Group:`)
      for (const s of list) console.log(`  id=${s.id} | "${s.name}" | county=${s.county}`)
    }
  }

  console.log('\n--- Same Google Maps Link ---')
  for (const [m, list] of byMap.entries()) {
    if (list.length > 1) {
      found = true
      console.log(`\n⚠ Same Map Link: ${m}`)
      for (const s of list) console.log(`  id=${s.id} | "${s.name}" | county=${s.county}`)
    }
  }

  if (!found) {
    console.log('\n✓ No obvious duplicates found.')
  }
}
run().catch(e => { console.error(e); process.exit(1) })