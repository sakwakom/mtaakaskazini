import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'
import fs from 'node:fs'

const payload = await getPayload({ config })
const AS_CSV = process.argv.includes('--csv')
const OUT_FILE = 'kpl-stadium-usage.csv'

async function main() {
  console.log('🔍 Grouping finished KPL matches by stadium...\n')

  // 1. Find KPL
  const comps = await payload.find({ 
    collection: 'competitions', 
    where: { name: { like: 'Kenya Premier League' } }, 
    limit: 1, 
    depth: 0 
  })
  
  const kpl = comps.docs[0]
  if (!kpl) {
    console.error('❌ Could not find Kenya Premier League competition.')
    process.exit(1)
  }

  // 2. Fetch all finished KPL matches, populating the stadium
  const res = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { competition: { equals: kpl.id } },
        { status: { equals: 'finished' } },
        { stadium: { exists: true } }
      ]
    },
    sort: 'kickoff',
    depth: 2, // Populate stadium object
    limit: 2000,
    pagination: false,
  })

  const matches = res.docs
  console.log(`Found ${matches.length} finished matches with a stadium.\n`)

  // 3. Group by stadium
  const stadiumGroups = new Map()

  for (const m of matches) {
    const stadium = m.stadium
    if (!stadium || typeof stadium !== 'object') continue

    const stadiumName = stadium.name || `Unknown (ID: ${stadium.id})`
    
    if (!stadiumGroups.has(stadiumName)) {
      stadiumGroups.set(stadiumName, {
        name: stadiumName,
        county: stadium.county || 'Unknown',
        matches: []
      })
    }
    
    stadiumGroups.get(stadiumName).matches.push(m)
  }

  // 4. Sort stadiums by match count (descending)
  const sortedStadiums = [...stadiumGroups.values()].sort((a, b) => b.matches.length - a.matches.length)

  // 5. Output
  if (AS_CSV) {
    const lines = ['Stadium,County,Matches Played']
    for (const s of sortedStadiums) {
      lines.push(`"${s.name}","${s.county}",${s.matches.length}`)
    }
    fs.writeFileSync(OUT_FILE, lines.join('\n'), 'utf8')
    console.log(`✅ Exported to ${OUT_FILE}`)
  } else {
    console.log('=== STADIUM USAGE REPORT ===\n')
    for (const s of sortedStadiums) {
      console.log(`🏟️  ${s.name} (${s.county}) — ${s.matches.length} match(es)`)
      
      // Optional: Print the matches for each stadium
      // for (const m of s.matches) {
      //   console.log(`   - ${new Date(m.kickoff).toLocaleDateString()} | ${m.label}`)
      // }
    }
    console.log('\n💡 Tip: Run with `--csv` to export this list to a spreadsheet.')
  }

  process.exit(0)
}

main().catch(e => { console.error(e); process.exit(1) })