import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })
const TARGET_DATE = '2026-11-21'

const JOBS = [
  {
    key: 'KCB RFC II (ESS)',
    teams: ['KCB RFC II', 'KCB II', 'KCB Lions II', 'KCB'],
    opps: ['Kabras RFC II', 'Kabras II', 'Kabras Sugar II', 'Kabras'],
    compHint: 'eric-shirley',
    later: false,
    starters: [
      ['Patrick Ouko', 1], ['Wilfred Waswa', 2], ['Eyan Obure', 3], ['Bernard Anyonje', 4], ['Clyde Kimaya', 5],
      ['Joseph Wanjala', 6], ['Bramwel Kilwake', 7], ['Ian Omoke', 8], ['Jenkins Kipruto', 9], ['Levy Amunga', 10],
      ['Dominic Sande', 11], ['Hillary Salano', 12], ['Eugene Omondi', 13], ['Melvin Mweresa', 14], ['Lionel Ajeliti', 15],
    ],
    subs: [
      ['Michael Oduor', 16], ['Thomas Okidia', 17], ['Erick Miheso', 18], ['Felix Makokha', 19],
      ['Ambasu Alela', 20], ['David Nyangige', 21], ['Elvis Namusasi', 22], ['Mburu Kihiti', 23],
    ],
  },
  {
    key: 'KCB RFC (Kenya Cup)',
    teams: ['KCB RFC', 'KCB Rugby', 'KCB'],
    opps: ['Kabras RFC', 'Kabras Sugar', 'Kabras'],
    compHint: '',
    later: true,
    starters: [
      ['Nick Okullo', 1], ['Fortune Omari', 2], ['Wilhite Mususi', 3], ['Winston Macharia', 4], ['Charles Dande', 5],
      ['Randy Wamah', 6], ['Elvis Olukusi', 7], ['Jotham Kahi', 8], ['Emmanuel Opondo', 9], ['Brian Wahinya', 10],
      ['Branton Lusisa', 11], ['Bob Muhati', 12], ['Vincent Onyala', 13], ['Austin Sikutwa', 14], ['Nygel Amaitsa', 15],
    ],
    subs: [
      ['Samson Mapesa', 16], ['Collins Ngoko', 17], ['Innocent Murunda', 18], ['Churchill Otieno', 19],
      ['Nelson Mwaki', 20], ['Samuel Mosiori', 21], ['Richel Wangila', 22], ['Steve Osumba', 23],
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
    list.some((x) => clean(lbl).includes(clean(x)) ? true : clean(x).includes(clean(lbl)))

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

console.log(APPLY ? '=== APPLYING KCB LINEUPS ===' : '=== DRY RUN ===')
for (const j of JOBS) await runJob(j)
if (!APPLY) console.log('\nNext: npx tsx scripts/set-kcb-nov21-lineups.ts --apply')
process.exit(0)
