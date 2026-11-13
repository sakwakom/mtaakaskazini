import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'
import fs from 'fs'

const payload = await getPayload({ config })

console.log('Fetching all stadiums...')

// Fetch all stadiums, sorted by name
const results = await payload.find({
  collection: 'stadiums',
  limit: 0, // 0 means fetch all
  sort: 'name',
})

const stadiums = results.docs.map((doc: any) => ({
  id: doc.id,
  name: doc.name,
  location: doc.location,
  county: doc.county,
  ownership: doc.ownership,
  authorityType: doc.authorityType,
  managingAuthority: doc.managingAuthority,
}))

console.log(`\n=== FOUND ${stadiums.length} STADIUMS ===\n`)

// Print a clean table to the terminal
stadiums.forEach((s) => {
  console.log(`${s.name.padEnd(35)} | ${String(s.ownership || '-').padEnd(8)} | ${String(s.authorityType || '-').padEnd(20)} | ${s.managingAuthority || '-'}`)
})

// Save to a JSON file for easy editing
fs.writeFileSync('stadiums-export.json', JSON.stringify(stadiums, null, 2))
console.log(`\n✅ Saved full details to stadiums-export.json`)

process.exit(0)
