import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })
const KO = '2026-12-05T16:00:00+03:00'

async function run() {
  // 1. All 2026-12-05 fixtures with real stadium relationship (not the legacy venue text field)
  console.log('=== Fixtures on 2026-12-05 ===')
  const day = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { kickoff: { greater_than_equal: '2026-12-05T00:00:00+03:00' } },
        { kickoff: { less_than_equal: '2026-12-05T23:59:59+03:00' } },
      ],
    },
    limit: 100, depth: 1,
  })
  for (const m of day.docs) {
    const st = typeof m.stadium === 'object' && m.stadium ? m.stadium.name : '(no stadium)'
    const time = new Date(m.kickoff).toLocaleTimeString('en-GB', {
      timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit',
    })
    const comp = typeof m.competition === 'object' && m.competition ? m.competition.name : '?'
    console.log(`  ${time} [${comp}] ${m.home} vs ${m.away} | stadium=${st} | status=${m.status}`)
  }

  // 2. Resolve Kenya Harlequins + Nakuru RFC
  const teams = (await payload.find({ collection: 'teams', limit: 2000 })).docs
  const h = teams.find(t => t.name === 'Kenya Harlequins')
  const a = teams.find(t => t.name === 'Nakuru RFC')
  if (!h || !a) { console.error('Team not found in DB'); process.exit(1) }
  console.log(`\nKenya Harlequins id=${h.id}, Nakuru RFC id=${a.id}`)

  // 3. Auto-fill target (mirrors Matches.ts homeGround logic)
  const homes = await payload.find({
    collection: 'stadiums',
    where: { and: [{ homeTeams: { equals: h.id } }, { active: { not_equals: false } }] },
    sort: 'name', limit: 20, depth: 0,
  })
  console.log('\n=== Kenya Harlequins home ground(s) ===')
  for (const s of homes.docs) console.log(`  ${s.name} (id=${s.id})`)
  if (homes.docs.length === 0) console.log('  (none set - stadium will stay blank on create)')

  let autoId = null
  if (homes.docs.length === 1) autoId = homes.docs[0].id
  else if (homes.docs.length > 1) {
    const last = await payload.find({
      collection: 'matches',
      where: {
        and: [
          { homeTeam: { equals: h.id } },
          { stadium: { in: homes.docs.map(s => s.id) } },
          { isNeutral: { not_equals: true } },
        ],
      },
      sort: '-kickoff', limit: 1, depth: 0,
    })
    autoId = last.docs[0]?.stadium ?? homes.docs[0].id
  }
  const autoSt = autoId ? homes.docs.find(s => s.id === autoId) : null
  console.log(`Auto-fill target: ${autoSt?.name ?? '(none)'}`)

  // 4. Real conflict check at auto-fill stadium, 16:00 EAT
  if (autoId) {
    const t = new Date(KO).getTime()
    const start = Math.floor(t / 60000) * 60000
    const conflict = await payload.find({
      collection: 'matches',
      where: {
        and: [
          { stadium: { equals: autoId } },
          { kickoff: { greater_than_equal: new Date(start).toISOString() } },
          { kickoff: { less_than: new Date(start + 60000).toISOString() } },
          { status: { not_equals: 'postponed' } },
        ],
      },
      limit: 5, depth: 1,
    })
    if (conflict.docs.length) {
      console.log(`\n⚠ REAL CONFLICT at ${autoSt.name} at 16:00 EAT:`)
      for (const c of conflict.docs)
        console.log(`   id=${c.id}  ${c.home} vs ${c.away}  (status=${c.status}, round=${c.round})`)
      console.log('\nSTOPPING - delete the conflicting fixture, then re-run.')
      return
    }
    console.log(`✓ No conflict at ${autoSt.name} 16:00 EAT - safe to create.`)
  }

  // 5. Already exists?
  const existing = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { homeTeam: { equals: h.id } },
        { awayTeam: { equals: a.id } },
        { kickoff: { greater_than_equal: '2026-12-05T00:00:00+03:00' } },
        { kickoff: { less_than_equal: '2026-12-05T23:59:59+03:00' } },
      ],
    },
    limit: 1,
  })
  if (existing.docs.length) {
    console.log(`\n⚠ Already exists: id=${existing.docs[0].id} - nothing to do.`)
    return
  }

  // 6. Create with all bypass contexts (kickoffRule is bypassed by skipClashCheck)
  const comp = (await payload.find({
    collection: 'competitions', where: { name: { equals: 'Kenya Cup' } },
  })).docs[0]
  const sport = (await payload.find({
    collection: 'sports', where: { name: { like: 'Rugby' } },
  })).docs[0]
  if (!comp) { console.error('Kenya Cup competition not found'); process.exit(1) }

  console.log(`\nCompetition format=${comp.format}, gender=${comp.gender}, season=${comp.season}`)
  console.log('\n=== Creating Kenya Harlequins vs Nakuru RFC (Gameweek 3) ===')
  try {
    const created = await payload.create({
      collection: 'matches',
      data: {
        competition: comp.id,
        homeTeam: h.id, awayTeam: a.id,
        home: 'Kenya Harlequins', away: 'Nakuru RFC',
        kickoff: KO, status: 'scheduled',
        round: 'Gameweek 3', sport: sport.id,
      },
      overrideAccess: true,
      context: {
        skipDraftLineups: true,
        skipGateSync: true,
        skipStadiumCheck: true,
        skipClashCheck: true,
        skipSportCheck: true,
      },
    })
    console.log(`✓ CREATED: id=${created.id} - ${created.label}`)
  } catch (err) {
    console.error(`✗ FAILED: ${err.message}`)
    if (err.data?.errors) console.error('Details:', JSON.stringify(err.data.errors, null, 2))
  }

  // 7. Final count
  const total = await payload.count({
    collection: 'matches',
    where: { competition: { equals: comp.id } },
  })
  console.log(`\nKenya Cup (Men) fixtures in DB: ${total.totalDocs} / 66`)
}
run().catch(e => { console.error(e); process.exit(1) })