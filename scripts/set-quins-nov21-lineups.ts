import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })
const TARGET_DATE = '2026-11-21'

const JOBS = [
  {
    key: 'Kenya Harlequin FC II (ESS)',
    teams: ['Kenya Harlequin FC II', 'Kenya Harlequins II', 'Harlequin II', 'Quins II', 'Kenya Harlequin', 'Kenya Harlequins'],
    opps: ['Strathmore Leos II', 'Strathmore II', 'Leos II', 'Strathmore Leos', 'Strathmore'],
    compHint: 'eric-shirley',
    later: false,
    starters: [
      ['Ezra Omondi', 1], ['Denzel Odando', 2], ['Daudi Jabita', 3], ['Desailly Wafula', 4], ['Brighton Mwalawa', 5],
      ['John Okwatch', 6], ['Ian Omondi', 7], ['Gilbert Ogutu', 8], ['Livingston Otieno', 9], ['Collins Bett', 10],
      ['William Wagala', 11], ['Bruce Abungana', 12], ['Davis Otundo', 13], ['Joshua Okello', 14], ['Franklin Mukaisi', 15],
    ],
    subs: [
      ['Bryson Matiko', 16], ['Brandan Mwendwa', 17], ['Michael Onsando', 18], ['Lemmy Kanzika', 19],
      ['Cornelius Ambaka', 20], ['Brighton Opiyo', 21], ['Derrick Shimenga', 22], ['Lawrence Ndungu', 23],
    ],
  },
  {
    key: 'Kenya Harlequin FC (Kenya Cup)',
    teams: ['Kenya Harlequin FC', 'Kenya Harlequins', 'Harlequin FC', 'Kenya Harlequin', 'Quins'],
    opps: ['Strathmore Leos', 'Strathmore', 'Leos'],
    compHint: 'kenya-cup',
    later: true,
    starters: [
      ['Winston Odhiambo', 1], ['Jeff Kiragu', 2], ['Nathaniel Mwangi', 3], ['Mario Abungu', 4], ['Bradley Odero', 5],
      ['Matthew Ouma', 6], ['Vincent Omondi', 7], ['Willy Tino', 8], ['Patrick Wainaina', 9], ['Faran Juma', 10],
      ['Brighton Omondi', 11], ['Albert Alela', 12], ['Alvin Mutachi', 13], ['Michael Ochieng', 14], ['Reuben Masoni', 15],
    ],
    subs: [
      ['Mohammed Khaidar', 16], ['Jaika Adams', 17], ['Collins Odiwuor', 18], ['George Owino', 19],
      ['Rodgers Odundo', 20], ['Simon Ochieng', 21], ['David Mwangi', 22], ['Ramadhan Masete', 23],
    ],
  },
] as const

const idOf = (v: any) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)
const clean = (s: unknown) => String(s ?? '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

async function findMatch(job: (typeof JOBS)[number]) {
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
  const has = (lbl: unknown, list: readonly string[]) =>
    list.some((x) => (clean(lbl).includes(clean(x)) ? true : clean(x).includes(clean(lbl))))

  const scored = (res.docs as any[])
    .map((m) => {
      const hT = has(m.home, job.teams)
      const aT = has(m.away, job.teams)
      const hO = has(m.home, job.opps)
      const aO = has(m.away, job.opps)
      let score = 0
      let side: 'home' | 'away' | null = null
      if (hT && aO) { score = 10; side = 'home' }
      else if (aT && hO) { score = 10; side = 'away' }
      else if (hT) { score = 4; side = 'home' }
      else if (aT) { score = 4; side = 'away' }
      const comp = typeof m.competition === 'object' && m.competition ? m.competition : {}
      const cStr = clean([comp.slug, comp.name, comp.shortName].filter(Boolean).join(' '))
      if (job.compHint && cStr.includes(clean(job.compHint))) score += 5
      return { m, side, score }
    })
    .filter((x) => x.score > 0 && x.side)

  scored.sort((a, b) =>
    b.score !== a.score
      ? b.score - a.score
      : job.later
        ? new Date(b.m.kickoff).getTime() - new Date(a.m.kickoff).getTime()
        : new Date(a.m.kickoff).getTime() - new Date(b.m.kickoff).getTime(),
  )
  return scored[0] ?? null
}

async function runJob(job: (typeof JOBS)[number]) {
  console.log(`\n--- ${job.key} ---`)
  const found = await findMatch(job)
  if (!found) return console.error(`❌ Fixture not found on ${TARGET_DATE}`)
  const { m, side } = found
  let teamId = idOf(side === 'home' ? m.homeTeam : m.awayTeam)
  if (!teamId) {
    for (const c of job.teams) {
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
  if (!teamId) return console.error(`❌ Team ID not found for ${job.key}`)
  console.log(`Match: ${m.label ?? `${m.home} vs ${m.away}`} | Side: ${side} | Team: ${teamId}`)

  const squadRes = await payload.find({
    collection: 'squad-players',
    where: { team: { equals: teamId } },
    limit: 250,
    depth: 0,
    overrideAccess: true,
  })
  const squad: any[] = [...squadRes.docs]
  const shirts = new Set<number>(squad.map((p) => p.shirtNumber).filter((n) => typeof n === 'number'))

  const ensure = async ([name, num]: readonly [string, number]) => {
    const c = clean(name)
    let hit = squad.find((p) => clean(p.name) === c)
    if (!hit) {
      const last = c.split(' ').pop() ?? ''
      if (last.length > 2) hit = squad.find((p) => clean(p.name).split(' ').includes(last))
    }
    if (hit) {
      console.log(`  [MATCH] ${name} -> ${hit.name} (${hit.id})`)
      return hit.id
    }
    const useNum = !shirts.has(num) ? num : undefined
    if (useNum) shirts.add(useNum)
    if (!APPLY) {
      console.log(`  [DRY CREATE] ${name} (#${useNum ?? 'omit'})`)
      return `dry_${c}`
    }
    const made: any = await payload.create({
      collection: 'squad-players',
      data: { name, team: teamId, ...(useNum ? { shirtNumber: useNum } : {}) } as any,
      overrideAccess: true,
    })
    squad.push(made)
    console.log(`  [CREATED] ${made.name} (${made.id})`)
    return made.id
  }

  const sIds = []
  for (const p of job.starters) sIds.push(await ensure(p))
  const bIds = []
  for (const p of job.subs) bIds.push(await ensure(p))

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
  }
}

console.log(APPLY ? '=== APPLYING QUINS LINEUPS ===' : '=== DRY RUN ===')
for (const j of JOBS) await runJob(j)
if (!APPLY) console.log('\nNext: npx tsx scripts/set-quins-nov21-lineups.ts --apply')
process.exit(0)
