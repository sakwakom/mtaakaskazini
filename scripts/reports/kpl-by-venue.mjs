import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

async function main() {
  console.log('🔍 Fetching all finished KPL matches by venue...\n')

  // 1. Find KPL
  const comps = await payload.find({
    collection: 'competitions',
    where: { name: { like: 'Kenya Premier League' } },
    limit: 1,
    depth: 0,
  })
  const kpl = comps.docs[0]
  if (!kpl) {
    console.error('❌ Could not find Kenya Premier League competition.')
    process.exit(1)
  }

  // 2. Fetch all finished matches, populating the stadium
  const res = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { competition: { equals: kpl.id } },
        { status: { equals: 'finished' } },
      ],
    },
    sort: 'kickoff',
    depth: 1, // Populate stadium
    limit: 2000,
    pagination: false,
  })

  const matches = res.docs
  console.log(`Found ${matches.length} finished KPL matches.\n`)

  // 3. Group by stadium
  const byStadium = new Map()

  for (const m of matches) {
    let stadiumName = 'Unknown Venue'
    if (m.stadium && typeof m.stadium === 'object') {
      stadiumName = m.stadium.name || `Unknown (ID: ${m.stadium.id})`
    } else if (m.venue) {
      // fallback to venue text field if it exists
      stadiumName = String(m.venue)
    }

    if (!byStadium.has(stadiumName)) byStadium.set(stadiumName, [])
    byStadium.get(stadiumName).push(m)
  }

  // 4. Sort stadiums alphabetically
  const sortedStadiums = [...byStadium.entries()].sort(([a], [b]) => a.localeCompare(b))

  // 5. Print each stadium with all its matches
  console.log('═'.repeat(95))
  console.log(`🏆  KPL FINISHED MATCHES — GROUPED BY VENUE (${sortedStadiums.length} venues)`)
  console.log('═'.repeat(95))

  for (const [stadium, list] of sortedStadiums) {
    console.log(`\n🏟️  ${stadium.toUpperCase()} — ${list.length} match(es)`)
    console.log('─'.repeat(95))

    // Sort matches by date within each stadium
    list.sort((a, b) => new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime())

    for (const m of list) {
      const date = new Date(m.kickoff).toLocaleDateString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Africa/Nairobi',
      })
      const label = m.label || `${m.home} v ${m.away}`
      const score = m.homeScore != null && m.awayScore != null
        ? `${m.homeScore}-${m.awayScore}`
        : '-'
      const round = m.round || ''

      console.log(`   ${date}  |  ${label.padEnd(45)}  |  ${score.padEnd(5)}  |  ${round}`)
    }
  }

  console.log('\n' + '═'.repeat(95))
  console.log('✅ Done.')

  process.exit(0)
}

main().catch(e => { console.error(e); process.exit(1) })