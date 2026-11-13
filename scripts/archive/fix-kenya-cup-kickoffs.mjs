import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

const TIMES = {
  men:   '16:00:00+03:00',
  ess:   '14:00:00+03:00',
  women: '12:00:00+03:00',
}

async function run() {
  console.log('Fixing Kenya Cup kickoff times...')

  const compsRes = await payload.find({ collection: 'competitions', limit: 200 })
  const findComp = (...names) =>
    compsRes.docs.find(c =>
      names.some(n => c.name.trim().toLowerCase() === n.toLowerCase())
    )

  const menComp   = findComp('Kenya Cup', "Men's Kenya Cup")
  const womenComp = findComp('Kenya Cup Women', "Women's Kenya Cup")
  const essComp   = findComp('ESS', 'Eric Shirley Shield')

  if (!menComp) { console.error('Kenya Cup not found'); process.exit(1) }

  const targets = [
    { comp: menComp,   label: 'Men',   time: TIMES.men   },
    { comp: womenComp, label: 'Women', time: TIMES.women },
    { comp: essComp,   label: 'ESS',   time: TIMES.ess   },
  ].filter(t => t.comp)

  let updated = 0, alreadyOk = 0, updateErrors = 0

  for (const { comp, label, time } of targets) {
    console.log(`\n[${label}] ${comp.name} -> ${time}`)
    const matches = await payload.find({
      collection: 'matches',
      where: { competition: { equals: comp.id } },
      limit: 1000,
      depth: 0,
    })

    for (const m of matches.docs) {
      const date = (m.kickoff || '').split('T')[0]
      if (!date) { console.warn(`  no kickoff on ${m.id}, skipping`); continue }

      const newKickoff = `${date}T${time}`
      if (m.kickoff === newKickoff) { alreadyOk++; continue }

      try {
        await payload.update({
          collection: 'matches',
          id: m.id,
          data: { kickoff: newKickoff },
          overrideAccess: true,
          context: { skipHooks: true, skipDraftLineups: true, skipStadiumCheck: true },
        })
        console.log(`  updated ${m.home} vs ${m.away}: ${m.kickoff} -> ${newKickoff}`)
        updated++
      } catch (err) {
        console.error(`  FAILED ${m.home} vs ${m.away}: ${err.message}`)
        updateErrors++
      }
    }
  }

  const missing = [
    { comp: menComp, time: TIMES.men,
      round: 'Gameweek 3', date: '2026-12-05',
      home: 'Kenya Harlequins', away: 'Nakuru RFC' },

    { comp: womenComp, time: TIMES.women,
      round: 'Gameweek 1', date: '2026-11-21',
      home: 'Jackals Women', away: 'Kenya Harlequins (Women)' },
    { comp: womenComp, time: TIMES.women,
      round: 'Gameweek 2', date: '2026-12-05',
      home: 'Kenya Harlequins (Women)', away: 'Impala Roans' },
    { comp: womenComp, time: TIMES.women,
      round: 'Gameweek 3', date: '2027-01-16',
      home: 'Kenya Harlequins (Women)', away: 'Kiambaa Ladies' },
    { comp: womenComp, time: TIMES.women,
      round: 'Gameweek 6', date: '2027-02-27',
      home: 'Kenya Harlequins (Women)', away: 'Mwamba Ladies' },
  ]

  const sportRes = await payload.find({ collection: 'sports', where: { name: { like: 'Rugby' } } })
  const sportId = sportRes.docs[0]?.id

  const teamsRes = await payload.find({ collection: 'teams', limit: 1000, depth: 0 })
  const teamMap = new Map()
  teamsRes.docs.forEach(t => teamMap.set(t.name.trim().toLowerCase(), t.id))

  const existingRes = await payload.find({
    collection: 'matches',
    where: { competition: { in: [menComp.id, womenComp?.id].filter(Boolean) } },
    limit: 2000, depth: 0,
  })
  const existingKeys = new Set(
    existingRes.docs.map(m =>
      `${m.homeTeam}|${m.awayTeam}|${(m.kickoff || '').split('T')[0]}`
    )
  )

  console.log('\nCreating missing fixtures...')
  let created = 0, skipped = 0, createErrors = 0

  for (const f of missing) {
    const homeId = teamMap.get(f.home.toLowerCase())
    const awayId = teamMap.get(f.away.toLowerCase())
    if (!homeId) { console.error(`  Team not found: ${f.home}`); createErrors++; continue }
    if (!awayId) { console.error(`  Team not found: ${f.away}`); createErrors++; continue }
    if (!f.comp) { console.error(`  Comp missing for ${f.home} vs ${f.away}`); createErrors++; continue }

    const k  = `${homeId}|${awayId}|${f.date}`
    const rk = `${awayId}|${homeId}|${f.date}`
    if (existingKeys.has(k) || existingKeys.has(rk)) {
      console.log(`  exists: ${f.home} vs ${f.away}`)
      skipped++; continue
    }

    try {
      await payload.create({
        collection: 'matches',
        data: {
          competition: f.comp.id,
          homeTeam: homeId,
          awayTeam: awayId,
          home: f.home,
          away: f.away,
          kickoff: `${f.date}T${f.time}`,
          status: 'scheduled',
          round: f.round,
          sport: sportId,
        },
        overrideAccess: true,
        context: { skipHooks: true, skipDraftLineups: true, skipStadiumCheck: true },
      })
      console.log(`  created: ${f.home} vs ${f.away} (${f.round}) @ ${f.time}`)
      existingKeys.add(k)
      created++
    } catch (err) {
      console.error(`  FAILED ${f.home} vs ${f.away}: ${err.message}`)
      createErrors++
    }
  }

  console.log('\nDone.')
  console.log(`  Kickoffs updated: ${updated}`)
  console.log(`  Already correct:  ${alreadyOk}`)
  console.log(`  Update errors:    ${updateErrors}`)
  console.log(`  Fixtures created: ${created}`)
  console.log(`  Fixtures skipped: ${skipped}`)
  console.log(`  Create errors:    ${createErrors}`)

  process.exit(createErrors + updateErrors > 0 ? 1 : 0)
}

run().catch(e => { console.error(e); process.exit(1) })
