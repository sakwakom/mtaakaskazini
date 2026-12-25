/**
 * audit-past-lineups-stats.mjs
 * Read-only audit of past-kickoff fixtures under:
 *   1. Football (all football competitions)
 *   2. Rugby — Kenya Cup only
 *
 * Reports how many are missing complete lineups (home + away), teamStats, or both.
 *
 * Run in VS Code (with .env / DATABASE_URL configured):
 *   npx tsx scripts/reports/audit-past-lineups-stats.mjs
 */
import 'dotenv/config'
import path from 'node:path'
import { getPayload } from 'payload'

const config = (await import(path.resolve(process.cwd(), 'src/payload.config.ts'))).default
const payload = await getPayload({ config })

function relName(v) {
  if (!v || typeof v !== 'object') return ''
  return String(v.name || v.slug || '')
}

function relSlug(v) {
  if (!v || typeof v !== 'object') return ''
  return String(v.slug || '').toLowerCase()
}

function relId(v) {
  return v && typeof v === 'object' ? v.id : v
}

function isFootballSport(sport) {
  const s = `${relSlug(sport)} ${relName(sport)}`.toLowerCase()
  return s.includes('football') || s.includes('soccer')
}

function isRugbySport(sport) {
  const s = `${relSlug(sport)} ${relName(sport)}`.toLowerCase()
  return s.includes('rugby')
}

function isKenyaCupCompetition(comp) {
  const s = `${relSlug(comp)} ${relName(comp)}`.toLowerCase()
  return s.includes('kenya cup') || s.includes('kenya-cup')
}

async function fetchAll(collection, where, depth = 1, pageSize = 200) {
  const docs = []
  let page = 1
  while (true) {
    const res = await payload.find({
      collection,
      where,
      depth,
      limit: pageSize,
      page,
      sort: '-kickoff',
    })
    docs.push(...res.docs)
    if (!res.hasNextPage) break
    page += 1
  }
  return docs
}

async function main() {
  const nowIso = new Date().toISOString()
  console.log(`Audit cutoff (now UTC): ${nowIso}\n`)

  // Fetch all past-kickoff matches
  const pastMatches = await fetchAll(
    'matches',
    {
      and: [
        { kickoff: { exists: true } },
        { kickoff: { less_than: nowIso } },
      ],
    },
    1,
  )

  const inScope = []
  let skippedNonActive = 0

  for (const m of pastMatches) {
    const football = isFootballSport(m.sport)
    const rugbyKenyaCup = isRugbySport(m.sport) && isKenyaCupCompetition(m.competition)
    if (!football && !rugbyKenyaCup) continue

    const status = String(m.status || '').toLowerCase()
    if (status === 'postponed' || status === 'cancelled') {
      skippedNonActive += 1
      continue
    }

    inScope.push({
      group: football ? 'Football' : 'Rugby — Kenya Cup',
      match: m,
    })
  }

  // Batch-load all lineups for in-scope matches
  const matchIds = inScope.map((x) => x.match.id)
  const lineupsByMatch = new Map()
  const chunkSize = 200
  for (let i = 0; i < matchIds.length; i += chunkSize) {
    const chunk = matchIds.slice(i, i + chunkSize)
    if (chunk.length === 0) break
    let page = 1
    while (true) {
      const res = await payload.find({
        collection: 'lineups',
        where: { match: { in: chunk } },
        depth: 0,
        limit: 500,
        page,
      })
      for (const l of res.docs) {
        const id = relId(l.match)
        if (!lineupsByMatch.has(id)) lineupsByMatch.set(id, new Set())
        lineupsByMatch.get(id).add(String(l.side || '').toLowerCase())
      }
      if (!res.hasNextPage) break
      page += 1
    }
  }

  const buckets = {
    Football: { total: 0, missingLineups: 0, missingStats: 0, missingBoth: 0, rows: [] },
    'Rugby — Kenya Cup': { total: 0, missingLineups: 0, missingStats: 0, missingBoth: 0, rows: [] },
  }

  for (const { group, match: m } of inScope) {
    const b = buckets[group]
    b.total += 1

    const sides = lineupsByMatch.get(m.id) || new Set()
    const hasHome = sides.has('home')
    const hasAway = sides.has('away')
    const missingLineup = !hasHome || !hasAway
    const missingStats = !Array.isArray(m.teamStats) || m.teamStats.length === 0

    if (missingLineup) b.missingLineups += 1
    if (missingStats) b.missingStats += 1
    if (missingLineup && missingStats) b.missingBoth += 1

    if (missingLineup || missingStats) {
      const lineupNote = !hasHome && !hasAway ? 'both' : !hasHome ? 'home' : !hasAway ? 'away' : 'ok'
      b.rows.push({
        id: m.id,
        date: m.kickoff ? new Date(m.kickoff).toISOString().slice(0, 10) : '?',
        comp: relName(m.competition) || '—',
        status: m.status || '—',
        label: m.label || `${relName(m.homeTeam)} vs ${relName(m.awayTeam)}`,
        missingLineup: lineupNote,
        missingStats: missingStats ? 'yes' : 'no',
      })
    }
  }

  console.log('=== SUMMARY (Past-kickoff fixtures; postponed/cancelled excluded) ===')
  console.log(`Skipped postponed/cancelled in scope: ${skippedNonActive}\n`)
  for (const [name, b] of Object.entries(buckets)) {
    console.log(`${name}:`)
    console.log(`  Total past fixtures:     ${b.total}`)
    console.log(`  Missing lineups:         ${b.missingLineups}`)
    console.log(`  Missing stats:           ${b.missingStats}`)
    console.log(`  Missing BOTH:            ${b.missingBoth}\n`)
  }

  for (const [name, b] of Object.entries(buckets)) {
    if (!b.rows.length) continue
    console.log(`=== ${name} — Missing Lineups / Stats (${b.rows.length}) ===`)
    for (const r of b.rows) {
      console.log(
        `[ID ${r.id}] ${r.date} | ${r.comp} | ${r.status} | ${r.label} | missingLineup=${r.missingLineup} | missingStats=${r.missingStats}`,
      )
    }
    console.log('')
  }

  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
