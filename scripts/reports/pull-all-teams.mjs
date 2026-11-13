import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'
import fs from 'node:fs'
import path from 'node:path'

// --- args -----------------------------------------------------------------

const argv = process.argv.slice(2)
const has    = (f) => argv.includes(f)
const getArg = (key) => {
  const hit = argv.find(a => a === `--${key}` || a.startsWith(`--${key}=`))
  if (!hit) return undefined
  if (hit.includes('=')) return hit.split('=').slice(1).join('=')
  const idx  = argv.indexOf(hit)
  const next = argv[idx + 1]
  return next && !next.startsWith('--') ? next : ''
}

const AS_JSON    = has('--json')
const AS_CSV     = has('--csv')
const FLAT       = has('--flat')
const INACTIVE   = has('--inactive')
const SPORT      = getArg('sport')
const COUNTY     = getArg('county')
const GENDER     = getArg('gender')
const COMPETITION = getArg('competition')
const FIELDS_ARG = getArg('fields')
const OUT_FILE   = getArg('out') || (AS_CSV ? 'teams-export.csv' : AS_JSON ? 'teams-export.json' : null)

const payload = await getPayload({ config })

// --- helpers --------------------------------------------------------------

const nz    = (v) => (v === undefined || v === null || v === '' ? '' : String(v))
const nzD   = (v) => (v === undefined || v === null || v === '' ? '—' : String(v))
const pad   = (s, w) => { const t = String(s); return t.length >= w ? t : t + ' '.repeat(w - t.length) }
const strip = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()

function refId(v) { return typeof v === 'object' && v !== null ? v.id : v }
function refName(v) {
  if (!v) return ''
  if (Array.isArray(v)) return v.map(refName).filter(Boolean).join(', ')
  if (typeof v === 'object') return v.name ?? v.title ?? v.slug ?? String(v.id)
  return String(v)
}
function refNames(v) {
  if (!v) return []
  if (Array.isArray(v)) return v.map(r => typeof r === 'object' ? (r.name ?? r.title ?? String(r.id)) : String(r))
  if (typeof v === 'object') return [v.name ?? v.title ?? String(v.id)]
  return [String(v)]
}

// --- 1. Build filter ------------------------------------------------------

const where = {}
const and = []

if (!INACTIVE) and.push({ active: { equals: true } })
if (COUNTY) and.push({ county: { like: COUNTY } })
if (GENDER) and.push({ gender: { equals: GENDER.toLowerCase() } })

// sport is a relationship — resolve by name first
if (SPORT) {
  const sportRes = await payload.find({
    collection: 'sports',
    where: { name: { like: SPORT } },
    limit: 5,
    depth: 0,
  })
  const sportIds = sportRes.docs.map(d => d.id)
  if (!sportIds.length) {
    console.error(`❌ No sports matched "${SPORT}".`)
    process.exit(1)
  }
  and.push({ sport: { in: sportIds } })
}

// competition — resolve by name
let competitionId = null
if (COMPETITION) {
  const compRes = await payload.find({
    collection: 'competitions',
    where: { name: { like: COMPETITION } },
    limit: 20,
    depth: 0,
  })
  if (!compRes.docs.length) {
    console.error(`❌ No competitions matched "${COMPETITION}".`)
    process.exit(1)
  }
  if (compRes.docs.length > 1) {
    console.error(`⚠️  Multiple competitions matched, using the first:`)
    compRes.docs.forEach(d => console.error(`    - ${d.name} (id ${d.id})`))
  }
  competitionId = compRes.docs[0].id
  // Depending on schema, membership could live on Teams.competitions or be
  // inferred from Matches. Try Teams first — fall back below if empty.
  and.push({ competitions: { in: [competitionId] } })
}

if (and.length) where.and = and

// --- 2. Fetch teams -------------------------------------------------------

let teamsRes = await payload.find({
  collection: 'teams',
  where: Object.keys(where).length ? where : undefined,
  limit: 10000,
  pagination: false,
  depth: 2, // populate sport + county + stadium
})

let teams = teamsRes.docs

// Fallback: if competition filter returned 0, infer team ids from matches
if (competitionId && teams.length === 0) {
  console.error('⚠️  No teams matched via Teams.competitions — falling back to Matches lookup.')
  const matchesRes = await payload.find({
    collection: 'matches',
    where: { competition: { equals: competitionId } },
    limit: 5000,
    pagination: false,
    depth: 0,
  })
  const teamIds = new Set()
  for (const m of matchesRes.docs) {
    const h = refId(m.homeTeam); if (h) teamIds.add(h)
    const a = refId(m.awayTeam); if (a) teamIds.add(a)
  }
  if (!teamIds.size) {
    console.error('❌ That competition has no teams linked and no matches either.')
    process.exit(1)
  }
  teamsRes = await payload.find({
    collection: 'teams',
    where: { id: { in: [...teamIds] } },
    limit: 10000,
    pagination: false,
    depth: 2,
  })
  teams = teamsRes.docs
}

console.error(`Loaded ${teams.length} team(s)`)

if (!teams.length) {
  console.error('❌ No teams matched your filters.')
  process.exit(1)
}

// --- 3. Sort --------------------------------------------------------------

teams.sort((a, b) => {
  const sa = refName(a.sport), sb = refName(b.sport)
  if (sa !== sb) return sa.localeCompare(sb)
  const ca = nz(a.county), cb = nz(b.county)
  if (ca !== cb) return ca.localeCompare(cb)
  return (a.name ?? '').localeCompare(b.name ?? '')
})

// --- 4. Shape each row ----------------------------------------------------

function shapeTeam(t) {
  return {
    id: t.id,
    name: t.name ?? '',
    shortName: t.shortName ?? t.abbreviation ?? '',
    slug: t.slug ?? '',
    sport: refName(t.sport),
    sportId: refId(t.sport),
    gender: t.gender ?? '',
    county: typeof t.county === 'object' ? refName(t.county) : (t.county ?? ''),
    homeStadium: refName(t.homeStadium ?? t.stadium),
    homeStadiumId: refId(t.homeStadium ?? t.stadium),
    competitions: refNames(t.competitions),
    founded: t.founded ?? t.foundedYear ?? '',
    active: t.active !== false,
  }
}

const rows = teams.map(shapeTeam)

// Optional --fields=a,b,c projection
const FIELDS = FIELDS_ARG ? FIELDS_ARG.split(',').map(s => s.trim()).filter(Boolean) : null
const project = (r) => {
  if (!FIELDS) return r
  const o = { id: r.id }
  for (const f of FIELDS) if (f in r) o[f] = r[f]
  return o
}

// --- 5. Output ------------------------------------------------------------

if (AS_JSON) {
  const out = {
    generatedAt: new Date().toISOString(),
    teamCount: rows.length,
    teams: rows.map(project),
  }
  const text = JSON.stringify(out, null, 2)
  if (OUT_FILE) {
    fs.writeFileSync(path.resolve(OUT_FILE), text, 'utf8')
    console.error(`✅ Wrote ${OUT_FILE} (${text.length.toLocaleString()} bytes)`)
  } else {
    console.log(text)
  }
  process.exit(0)
}

if (AS_CSV) {
  const headers = [
    'id','name','short_name','slug','sport','gender',
    'county','home_stadium','competitions','founded','active',
  ]
  const esc = (v) => {
    const s = nz(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [headers.join(',')]
  for (const r of rows) {
    lines.push([
      r.id, r.name, r.shortName, r.slug, r.sport, r.gender,
      r.county, r.homeStadium, r.competitions.join('; '), r.founded,
      r.active ? 'yes' : 'no',
    ].map(esc).join(','))
  }
  fs.writeFileSync(path.resolve(OUT_FILE), lines.join('\n'), 'utf8')
  console.error(`✅ Wrote ${OUT_FILE} (${rows.length} team row(s))`)
  process.exit(0)
}

// Console — grouped by sport, then county
if (FLAT) {
  console.log(
    pad('Team', 30) + ' | ' +
    pad('Sport', 12) + ' | ' +
    pad('County', 14) + ' | ' +
    pad('Gender', 6) + ' | ' +
    'Stadium'
  )
  console.log('-'.repeat(30) + '-+-' + '-'.repeat(12) + '-+-' + '-'.repeat(14) + '-+-' + '-'.repeat(6) + '-+-' + '-'.repeat(24))
  for (const r of rows) {
    console.log(
      pad(r.name, 30) + ' | ' +
      pad(nzD(r.sport), 12) + ' | ' +
      pad(nzD(r.county), 14) + ' | ' +
      pad(nzD(r.gender), 6) + ' | ' +
      nzD(r.homeStadium)
    )
  }
  console.log(`\nTotal: ${rows.length} team(s)\n`)
} else {
  const bySport = new Map()
  for (const r of rows) {
    const key = r.sport || '(no sport)'
    if (!bySport.has(key)) bySport.set(key, new Map())
    const byCounty = bySport.get(key)
    const ck = r.county || '(no county)'
    if (!byCounty.has(ck)) byCounty.set(ck, [])
    byCounty.get(ck).push(r)
  }

  console.log('\n=== TEAMS ===\n')
  let grand = 0
  for (const [sport, countyMap] of bySport) {
    const sportTotal = [...countyMap.values()].reduce((n, a) => n + a.length, 0)
    grand += sportTotal
    console.log(`\n## ${sport}  (${sportTotal} team(s))`)
    console.log('='.repeat(70))
    for (const [county, arr] of countyMap) {
      console.log(`\n  📍 ${county}  (${arr.length})`)
      for (const r of arr) {
        const gn = r.gender ? ` [${r.gender}]` : ''
        const st = r.homeStadium ? `  → ${r.homeStadium}` : ''
        const inactive = r.active ? '' : '  (inactive)'
        console.log(`     • ${r.name}${gn}${st}${inactive}`)
      }
    }
  }
  console.log(`\n=== TOTAL: ${grand} team(s) ===\n`)
}