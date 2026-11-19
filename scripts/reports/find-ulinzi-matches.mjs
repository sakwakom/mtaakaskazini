import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'
import fs from 'node:fs'

const payload = await getPayload({ config })
const AS_CSV = process.argv.includes('--csv')
const OUT_FILE = 'ulinzi-stars-matches.csv'

async function main() {
  console.log('🔍 Finding Ulinzi Stars (Men\'s Football) matches...\n')

  // 1. Find the exact team
  const teams = await payload.find({ 
    collection: 'teams', 
    where: { name: { like: 'Ulinzi' } }, 
    limit: 10, 
    depth: 1 
  })
  
  const ulinzi = teams.docs.find(t => {
    const isFootball = t.sport && typeof t.sport === 'object' 
      ? t.sport.slug.startsWith('football') 
      : true
    const isMen = t.gender === 'men'
    const isStars = String(t.name).toLowerCase().includes('stars')
    return isFootball && isMen && isStars
  })

  if (!ulinzi) {
    console.error('❌ Could not find Ulinzi Stars (Men\'s Football)')
    process.exit(1)
  }

  console.log(`✅ Found Team: ${ulinzi.name} (ID: ${ulinzi.id})\n`)

  // 2. Fetch all their matches
  const res = await payload.find({
    collection: 'matches',
    where: {
      or: [
        { homeTeam: { equals: ulinzi.id } },
        { awayTeam: { equals: ulinzi.id } }
      ]
    },
    sort: '-kickoff',
    depth: 2, // Populate stadium and teams
    limit: 2000,
    pagination: false,
  })

  const matches = res.docs
  console.log(`Found ${matches.length} matches for ${ulinzi.name}.\n`)

  // 3. Format the data
  const rows = matches.map(m => {
    const isHome = String(m.homeTeam) === String(ulinzi.id) || (typeof m.homeTeam === 'object' && m.homeTeam?.id === ulinzi.id)
    const opponent = isHome ? m.away : m.home
    const stadium = m.stadium && typeof m.stadium === 'object' ? m.stadium.name : (m.stadium || null)
    const date = new Date(m.kickoff).toLocaleDateString('en-GB', { timeZone: 'Africa/Nairobi' })
    const score = m.homeScore != null && m.awayScore != null ? `${m.homeScore}-${m.awayScore}` : '-'
    
    return {
      Date: date,
      Opponent: opponent,
      Venue: isHome ? 'Home' : 'Away',
      Stadium: stadium || 'Unknown',
      Score: score,
      Status: m.status,
      Competition: typeof m.competition === 'object' ? m.competition.name : m.competition
    }
  })

  // 4. Output
  if (AS_CSV) {
    const headers = ['Date', 'Opponent', 'Venue', 'Stadium', 'Score', 'Status', 'Competition']
    const lines = [headers.join(',')]
    
    for (const r of rows) {
      // Escape commas in strings
      const vals = headers.map(h => `"${String(r[h]).replace(/"/g, '""')}"`)
      lines.push(vals.join(','))
    }
    
    fs.writeFileSync(OUT_FILE, lines.join('\n'), 'utf8')
    console.log(`✅ Exported ${rows.length} matches to ${OUT_FILE}`)
  } else {
    // Console Print
    console.log('='.repeat(90))
    console.log('DATE       | OPPONENT                 | VENUE | STADIUM                | SCORE | STATUS')
    console.log('='.repeat(90))
    
    for (const r of rows) {
      const date = r.Date.padEnd(10)
      const opp = r.Opponent.padEnd(24)
      const venue = r.Venue.padEnd(5)
      const stadium = r.Stadium.padEnd(22)
      const score = r.Score.padEnd(5)
      const status = r.Status
      
      console.log(`${date} | ${opp} | ${venue} | ${stadium} | ${score} | ${status}`)
    }
    console.log('='.repeat(90))
    console.log('\n💡 Tip: Run with `--csv` to export to a spreadsheet.')
  }

  process.exit(0)
}

main().catch(e => { console.error(e); process.exit(1) })