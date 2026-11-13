import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'
import fs from 'node:fs'

const payload = await getPayload({ config })

async function main() {
  console.log('=== GENERATING KPL LINEUP REPORT ===\n')

  // 1. Find the KPL Competition
  const compRes = await payload.find({
    collection: 'competitions',
    where: { name: { like: 'Kenya Premier League' } },
    limit: 1
  })
  const comp = compRes.docs[0]
  if (!comp) {
    console.error('❌ Kenya Premier League not found')
    process.exit(1)
  }

  // 2. Fetch all KPL matches
  const matchesRes = await payload.find({
    collection: 'matches',
    where: { competition: { equals: comp.id } },
    limit: 1000,
    depth: 0,
    sort: 'kickoff'
  })
  const matches = matchesRes.docs
  console.log(`Found ${matches.length} matches. Fetching lineups...`)

  // 3. Fetch all lineups for these matches
  const matchIds = matches.map(m => m.id)
  const lineupsRes = await payload.find({
    collection: 'lineups',
    where: { match: { in: matchIds } },
    limit: 2000,
    depth: 2 // We need player names
  })
  const lineups = lineupsRes.docs
  console.log(`Found ${lineups.length} lineups total.\n`)

  // 4. Map lineups to matches
  const lineupsByMatch = new Map()
  for (const l of lineups) {
    const mid = typeof l.match === 'object' ? l.match.id : l.match
    if (!lineupsByMatch.has(mid)) lineupsByMatch.set(mid, [])
    lineupsByMatch.get(mid).push(l)
  }

  const out = []
  out.push('=== KPL LINEUP COMPLETION REPORT ===')
  out.push(`Generated: ${new Date().toISOString()}\n`)

  let completeCount = 0
  let draftCount = 0
  let missingCount = 0

  // 5. Iterate through matches and print lineups
  for (const m of matches) {
    const matchLineups = lineupsByMatch.get(m.id) || []
    
    // If no lineups exist at all for this match, skip it to save space
    if (matchLineups.length === 0) continue

    const date = m.kickoff.split('T')[0]
    
    out.push(`\n======================================================`)
    out.push(`MATCH: ${m.home} vs ${m.away} (${date})`)
    out.push(`Status: ${m.status} | Match ID: ${m.id}`)
    out.push(`======================================================`)

    const sides = ['home', 'away']
    
    for (const side of sides) {
      const l = matchLineups.find(x => x.side === side)
      const teamName = side === 'home' ? m.home : m.away

      if (!l) {
        out.push(`\n[${side.toUpperCase()}] ${teamName} - ❌ NO LINEUP`)
        missingCount++
        continue
      }

      const statusLabel = l.complete ? '✅ COMPLETE' : '⚠️ DRAFT'
      if (l.complete) completeCount++
      else draftCount++

      out.push(`\n[${side.toUpperCase()}] ${teamName} - ${statusLabel}`)

      // Goalkeeper
      const gk = l.goalkeeper
      let gkName = '(None)'
      if (gk && typeof gk === 'object') gkName = gk.name
      out.push(`  GK: ${gkName}`)

      // Starting XI
      out.push(`  Starters (${(l.starting || []).length}):`)
      if (!l.starting || l.starting.length === 0) {
        out.push(`    (Empty)`)
      } else {
        for (const row of l.starting) {
          const p = row.player
          if (p && typeof p === 'object') {
            const num = p.shirtNumber ? `#${p.shirtNumber}` : '#--'
            out.push(`    - ${num.padEnd(4)} ${p.name}`)
          } else {
            out.push(`    - (Unknown Player ID ${p})`)
          }
        }
      }

      // Subs
      out.push(`  Subs (${(l.substitutes || []).length}):`)
      if (!l.substitutes || l.substitutes.length === 0) {
        out.push(`    (Empty)`)
      } else {
        for (const row of l.substitutes) {
          const p = row.player
          if (p && typeof p === 'object') {
            const num = p.shirtNumber ? `#${p.shirtNumber}` : '#--'
            out.push(`    - ${num.padEnd(4)} ${p.name}`)
          } else {
            out.push(`    - (Unknown Player ID ${p})`)
          }
        }
      }
    }
  }

  out.push(`\n======================================================`)
  out.push(`SUMMARY`)
  out.push(`======================================================`)
  out.push(`Total Complete Lineups: ${completeCount}`)
  out.push(`Total Draft Lineups:    ${draftCount}`)
  out.push(`Total Missing Lineups:  ${missingCount}`)

  const text = out.join('\n')
  fs.writeFileSync('kpl-lineups-report.txt', text, 'utf8')

  console.log(`✅ Report saved to: kpl-lineups-report.txt`)
  console.log(`   Complete Lineups: ${completeCount}`)
  console.log(`   Draft Lineups:    ${draftCount}`)
  console.log(`   Missing Lineups:  ${missingCount}`)
}

main().catch(e => { console.error(e); process.exit(1) })