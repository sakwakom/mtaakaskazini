import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'
import fs from 'node:fs'

const payload = await getPayload({ config })

const AS_JSON = process.argv.includes('--json')
const AS_CSV = process.argv.includes('--csv')
const OUT_FILE = process.argv.find(a => a.startsWith('--out='))?.split('=')[1]

// Helper to extract names from relationships
const extractNames = (val) => {
  if (!val) return ''
  if (Array.isArray(val)) return val.map(v => typeof v === 'object' ? v.name : v).join(', ')
  if (typeof val === 'object') return val.name || val.title || String(val.id)
  return String(val)
}

async function main() {
  console.log('Fetching all stadiums...')
  
  const res = await payload.find({
    collection: 'stadiums',
    limit: 2000,
    pagination: false,
    depth: 2, // Populate relationships (county, teams, etc.)
  })

  const stadiums = res.docs.map(s => ({
    Name: s.name,
    Country: s.country || '',
    County: extractNames(s.county),
    Constituency: extractNames(s.constituency),
    Location: s.location || '',
    Capacity: s.capacity || '',
    HireCost: s.hireCost || '',
    Ownership: s.ownership || '',
    AuthorityType: s.authorityType || '',
    AuthorityCounty: extractNames(s.authorityCounty),
    ManagingAuthority: s.managingAuthority || '',
    PrivateOwnerType: s.privateOwnerType || '',
    OwnerTeams: extractNames(s.ownerTeams),
    HomeTeams: extractNames(s.homeTeams),
    Active: s.active ? 'Yes' : 'No',
  }))

  if (AS_JSON) {
    const text = JSON.stringify(stadiums, null, 2)
    if (OUT_FILE) {
      fs.writeFileSync(OUT_FILE, text, 'utf8')
      console.log(`✅ Wrote ${OUT_FILE} (${stadiums.length} stadiums)`)
    } else {
      console.log(text)
    }
    process.exit(0)
  }

  if (AS_CSV) {
    const headers = Object.keys(stadiums[0] || {})
    const esc = (v) => {
      const str = String(v || '')
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
    }
    
    const lines = [headers.join(',')]
    for (const row of stadiums) {
      lines.push(headers.map(h => esc(row[h])).join(','))
    }
    
    const text = lines.join('\n')
    if (OUT_FILE) {
      fs.writeFileSync(OUT_FILE, text, 'utf8')
      console.log(`✅ Wrote ${OUT_FILE} (${stadiums.length} stadiums)`)
    } else {
      console.log(text)
    }
    process.exit(0)
  }

  // Console Table
  console.log(`\n=== STADIUMS (${stadiums.length}) ===\n`)
  for (const s of stadiums) {
    console.log(`📍 ${s.Name} [${s.Country}]`)
    console.log(`   Location: ${s.Location} | County: ${s.County} | Constituency: ${s.Constituency}`)
    console.log(`   Capacity: ${s.Capacity} | Hire Cost: ${s.HireCost} KES`)
    console.log(`   Ownership: ${s.Ownership} | Type: ${s.AuthorityType} | Authority: ${s.ManagingAuthority}`)
    if (s.OwnerTeams) console.log(`   Owners: ${s.OwnerTeams}`)
    if (s.HomeTeams) console.log(`   Home Teams: ${s.HomeTeams}`)
    console.log('---')
  }
}

main().catch(e => { console.error(e); process.exit(1) })