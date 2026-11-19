import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

async function main() {
  console.log('🔍 Running Finished Match Audit...\n')

  // 1. Find KPL
  const comps = await payload.find({ collection: 'competitions', where: { name: { like: 'Kenya Premier League' } }, limit: 1, depth: 0 })
  const kpl = comps.docs[0]
  if (!kpl) {
    console.error('❌ Could not find Kenya Premier League competition.')
    process.exit(1)
  }

  // ==========================================
  // CHECK 1: All Finished Matches Without Stadium
  // ==========================================
  const noStadium = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { status: { equals: 'finished' } },
        { or: [
          { stadium: { exists: false } },
          { stadium: { equals: null } }
        ]}
      ]
    },
    sort: '-kickoff',
    depth: 0,
    limit: 500
  })

  console.log(`=== 1. ALL FINISHED MATCHES WITHOUT STADIUM (${noStadium.totalDocs}) ===`)
  if (noStadium.docs.length === 0) {
    console.log('✅ None found. All finished matches have a stadium.\n')
  } else {
    noStadium.docs.forEach(m => {
      console.log(`❌ [ID: ${m.id}] ${new Date(m.kickoff).toLocaleDateString()} | ${m.label}`)
    })
    console.log('')
  }

  // ==========================================
  // CHECK 2 & 3: KPL Matches Without CR / Lineups
  // ==========================================
  // Fetch all finished KPL matches
  const kplMatches = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { status: { equals: 'finished' } },
        { competition: { equals: kpl.id } }
      ]
    },
    sort: '-kickoff',
    depth: 1, // Populate officials
    limit: 500
  })

  // Fetch all lineups for these matches so we can count them
  const matchIds = kplMatches.docs.map(m => m.id)
  const lineups = await payload.find({
    collection: 'lineups',
    where: { match: { in: matchIds } },
    depth: 0,
    limit: 2000,
  })

  // Group lineups by match ID
  const lineupsByMatch = new Map()
  lineups.docs.forEach(l => {
    const mId = typeof l.match === 'object' ? l.match.id : l.match
    if (!lineupsByMatch.has(mId)) lineupsByMatch.set(mId, [])
    lineupsByMatch.get(mId).push(l.side)
  })

  const missingCR = []
  const missingLineups = []

  for (const m of kplMatches.docs) {
    // Check for CR (Centre Referee)
    const hasCR = m.officials?.some(o => {
      const role = String(o.role).toLowerCase()
      return role === 'cr' || role.includes('centre') || role.includes('center') || role.includes('referee')
    })
    
    if (!hasCR) {
      missingCR.push(m)
    }

    // Check for Lineups (Needs both home and away)
    const sides = lineupsByMatch.get(m.id) || []
    const hasHome = sides.includes('home')
    const hasAway = sides.includes('away')
    
    if (!hasHome || !hasAway) {
      missingLineups.push({ match: m, hasHome, hasAway })
    }
  }

  console.log(`=== 2. KPL FINISHED MATCHES WITHOUT A CENTRE REFEREE (${missingCR.length}) ===`)
  if (missingCR.length === 0) {
    console.log('✅ None found. All finished KPL matches have a CR.\n')
  } else {
    missingCR.forEach(m => {
      console.log(`❌ [ID: ${m.id}] ${new Date(m.kickoff).toLocaleDateString()} | ${m.label}`)
    })
    console.log('')
  }

  console.log(`=== 3. KPL FINISHED MATCHES WITHOUT COMPLETE LINEUPS (${missingLineups.length}) ===`)
  if (missingLineups.length === 0) {
    console.log('✅ None found. All finished KPL matches have both Home and Away lineups.\n')
  } else {
    missingLineups.forEach(({ match: m, hasHome, hasAway }) => {
      const missingText = !hasHome && !hasAway ? 'Both sides' : !hasHome ? 'Home only' : 'Away only'
      console.log(`❌ [ID: ${m.id}] ${new Date(m.kickoff).toLocaleDateString()} | ${m.label} (Missing: ${missingText})`)
    })
    console.log('')
  }

  console.log('✅ Audit complete.')
  process.exit(0)
}

main().catch(e => { console.error(e); process.exit(1) })