import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })
const TARGET_DATE = '2026-11-21'

const TEAM_CANDIDATES = ['Mombasa RFC', 'Mombasa Sports Club', 'Mombasa']
const OPP_CANDIDATES = ['South Coast Pirates', 'South Coast', 'Pirates']
const COMP_HINT = 'championship'

const STARTERS = [
  'Karani Alvin',
  'Tinga Jacob',
  'Baya Benjamin',
  'Osialai David',
  'Okello Lazarus',
  'Buluma Sean',
  'Abdallah Roy',
  'Obuyu Elias',
  'Bulogosi Brooks',
  'Mohammed Yunus',
  'Osindi Jared',
  'Sadik Abdul C',
  'Malenya Newton',
  'Muturi Edmond',
  'Mulako Bilal',
]

const SUBS = [
  'Mohammed Yassin A.B.D.I',
  'Mutua Samuel',
  'Lewa Martin',
  'Omondi Brighton',
  'Maraga Sammy',
  'Pwapo John',
  'Njaguru Dennis',
  'Magembe Kevin',
]

const idOf = (v: any) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)
const clean = (s: unknown) => String(s ?? '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

async function findMatch() {
  const res = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { kickoff: { greater_than_equal: `${TARGET_DATE}T00:00:00+03:00` } },
        { kickoff: { less_than_equal: `${TARGET_DATE}T23:59:59.999+03:00` } },
      ],
    },
    sort: 'kickoff',
    limit: 50,
    depth: 2,
    overrideAccess: true,
  })

  const has = (lbl: unknown, list: string[]) =>
    list.some((x) => (clean(lbl).includes(clean(x)) ? true : clean(x).includes(clean(lbl))))

  const scored = (res.docs as any[])
    .map((m) => {
      const hT = has(m.home, TEAM_CANDIDATES)
      const aT = has(m.away, TEAM_CANDIDATES)
      const hO = has(m.home, OPP_CANDIDATES)
      const aO = has(m.away, OPP_CANDIDATES)
      let score = 0
      let side: 'home' | 'away' | null = null
      if (hT && aO) { score = 10; side = 'home' }
      else if (aT && hO) { score = 10; side = 'away' }
      else if (hT) { score = 4; side = 'home' }
      else if (aT) { score = 4; side = 'away' }

      const comp = typeof m.competition === 'object' && m.competition ? m.competition : {}
      const cStr = clean([comp.slug, comp.name, comp.shortName].filter(Boolean).join(' '))
      if (COMP_HINT && cStr.includes(clean(COMP_HINT))) score += 5

      return { m, side, score }
    })
    .filter((x) => x.score > 0 && x.side)

  scored.sort((a, b) => b.score - a.score)
  return scored[0] ?? null
}

async function main() {
  console.log(APPLY ? '=== APPLYING MOMBASA RFC LINEUP ===' : '=== DRY RUN ===')
  const found = await findMatch()
  if (!found) {
    console.error(`❌ Fixture not found on ${TARGET_DATE} for Mombasa RFC vs South Coast Pirates`)
    process.exit(1)
  }

  const { m, side } = found
  let teamId = idOf(side === 'home' ? m.homeTeam : m.awayTeam)
  if (!teamId) {
    for (const c of TEAM_CANDIDATES) {
      const r = await payload.find({
        collection: 'teams',
        where: { or: [{ name: { like: c } }, { displayName: { like: c } }] },
        limit: 5,
        depth: 0,
        overrideAccess: true,
      })
      if (r.docs[0]) { teamId = r.docs[0].id; break }
    }
  }

  if (!teamId) {
    console.error('❌ Could not resolve team ID for Mombasa RFC')
    process.exit(1)
  }

  console.log(`Match: ${m.label ?? `${m.home} vs ${m.away}`} | Side: ${side} | Team: ${teamId}`)

  const squadRes = await payload.find({
    collection: 'squad-players',
    where: { team: { equals: teamId } },
    limit: 250,
    depth: 0,
    overrideAccess: true,
  })
  const squad: any[] = [...squadRes.docs]

  const ensure = async (name: string) => {
    const c = clean(name)
    let hit = squad.find((p) => clean(p.name) === c)
    if (!hit) {
      const parts = c.split(' ').filter(Boolean)
      for (const token of parts) {
        if (token.length > 2) {
          hit = squad.find((p) => clean(p.name).split(' ').includes(token))
          if (hit) break
        }
      }
    }
    if (hit) {
      console.log(`  [MATCH] ${name} -> ${hit.name} (${hit.id})`)
      return hit.id
    }
    if (!APPLY) {
      console.log(`  [DRY CREATE] ${name}`)
      return `dry_${c}`
    }
    const made: any = await payload.create({
      collection: 'squad-players',
      data: { name, team: teamId } as any,
      overrideAccess: true,
    })
    squad.push(made)
    console.log(`  [CREATED] ${made.name} (${made.id})`)
    return made.id
  }

  const sIds: any[] = []
  for (const p of STARTERS) sIds.push(await ensure(p))
  const bIds: any[] = []
  for (const p of SUBS) bIds.push(await ensure(p))

  const data: any = {
    match: m.id,
    side,
    format: 'rugby-15',
    starting: sIds.slice(0, 10).map((player) => ({ player })),
    startingMore: sIds.slice(10, 15).map((player) => ({ player })),
    substitutes: bIds.map((player) => ({ player })),
    complete: true,
  }

  const ex = await payload.find({
    collection: 'lineups',
    where: { and: [{ match: { equals: m.id } }, { side: { equals: side } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  if (APPLY) {
    if (ex.docs[0]) {
      await payload.update({
        collection: 'lineups',
        id: ex.docs[0].id,
        data,
        overrideAccess: true,
        context: { skipLineupCopy: true },
      })
      console.log(`✅ Updated lineup ${ex.docs[0].id}`)
    } else {
      const created = await payload.create({
        collection: 'lineups',
        data,
        overrideAccess: true,
        context: { skipLineupCopy: true },
      })
      console.log(`✅ Created lineup ${created.id}`)
    }
  } else {
    console.log(`[DRY] Would ${ex.docs[0] ? 'update' : 'create'} lineup (15 starters, 8 subs)`)
    console.log('\nNext: npx tsx scripts/set-mombasa-nov21-lineup.ts --apply')
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
