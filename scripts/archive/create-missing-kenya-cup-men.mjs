import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

const KO = 'T16:00:00+03:00'

// Canonicalise source names → DB names
const NAME_MAP = {
  'kenya harlequin fc': 'Kenya Harlequins',
  'kenya harlequin':    'Kenya Harlequins',
  'kenya harlequins':   'Kenya Harlequins',
  'ku blak blad':       'KU Blakblad',
  'ku blakblad':        'KU Blakblad',
  'kabras sugar rfc':   'Kabras RFC',
  'kabras rfc':         'Kabras RFC',
  'kcb rugby':          'KCB RFC',
  'kcb rfc':            'KCB RFC',
  'nondescripts':       'Nondescripts RFC',
  'nondescripts rfc':   'Nondescripts RFC',
}

const canon = (n) => NAME_MAP[n.trim().toLowerCase()] || n.trim()

// source uses "Week N" — we keep "Gameweek N" for consistency with existing rows
const schedule = [
  ['Gameweek 1',  '2026-11-21', [
    ['JKUAT Cougars','Nakuru RFC'],
    ['Daystar Falcons','Menengai Oilers'],
    ['Kenya Harlequin FC','Strathmore Leos'],
    ['Impala RFC','Nondescripts'],
    ['Mwamba RFC','KU Blak Blad'],
    ['Kabras Sugar RFC','KCB Rugby'],
  ]],
  ['Gameweek 2',  '2026-11-28', [
    ['KCB Rugby','JKUAT Cougars'],
    ['KU Blak Blad','Kabras Sugar RFC'],
    ['Nondescripts RFC','Mwamba RFC'],
    ['Strathmore Leos','Impala RFC'],
    ['Menengai Oilers','Kenya Harlequin FC'],
    ['Nakuru RFC','Daystar Falcons'],
  ]],
  ['Gameweek 3',  '2026-12-05', [
    ['JKUAT Cougars','Daystar Falcons'],
    ['Kenya Harlequin FC','Nakuru RFC'],
    ['Impala RFC','Menengai Oilers'],
    ['Mwamba RFC','Strathmore Leos'],
    ['Kabras Sugar RFC','Nondescripts RFC'],
    ['KCB Rugby','KU Blak Blad'],
  ]],
  // Week 4 (12 Dec 2026) — Enterprise Cup / Mwamba Cup: SKIPPED
  ['Gameweek 5',  '2027-01-09', [
    ['KU Blak Blad','JKUAT Cougars'],
    ['Nondescripts RFC','KCB Rugby'],
    ['Strathmore Leos','Kabras Sugar RFC'],
    ['Menengai Oilers','Mwamba RFC'],
    ['Nakuru RFC','Impala RFC'],
    ['Daystar Falcons','Kenya Harlequin FC'],
  ]],
  ['Gameweek 6',  '2027-01-16', [
    ['Kabras Sugar RFC','JKUAT Cougars'],
    ['KCB Rugby','Mwamba RFC'],
    ['KU Blak Blad','Impala RFC'],
    ['Nondescripts RFC','Kenya Harlequin FC'],
    ['Strathmore Leos','Daystar Falcons'],
    ['Menengai Oilers','Nakuru RFC'],
  ]],
  // 23 Jan 2027 — SVNS break: no fixtures
  ['Gameweek 7',  '2027-01-30', [
    ['Menengai Oilers','JKUAT Cougars'],
    ['Nakuru RFC','Strathmore Leos'],
    ['Daystar Falcons','Nondescripts RFC'],
    ['Kenya Harlequin FC','KU Blak Blad'],
    ['Impala RFC','KCB Rugby'],
    ['Mwamba RFC','Kabras Sugar RFC'],
  ]],
  ['Gameweek 8',  '2027-02-06', [
    ['JKUAT Cougars','Mwamba RFC'],
    ['Kabras Sugar RFC','Impala RFC'],
    ['KCB Rugby','Kenya Harlequins'],
    ['KU Blak Blad','Daystar Falcons'],
    ['Nondescripts RFC','Nakuru RFC'],
    ['Strathmore Leos','Menengai Oilers'],
  ]],
  // 13 Feb 2027 — Enterprise/Mwamba QF: SKIPPED
  ['Gameweek 9',  '2027-02-20', [
    ['Strathmore Leos','JKUAT Cougars'],
    ['Menengai Oilers','Nondescripts'],
    ['Nakuru RFC','KU Blak Blad'],
    ['Daystar Falcons','KCB Rugby'],
    ['Kenya Harlequin FC','Kabras Sugar RFC'],
    ['Impala RFC','Mwamba RFC'],
  ]],
  ['Gameweek 10', '2027-02-27', [
    ['JKUAT Cougars','Impala RFC'],
    ['Mwamba RFC','Kenya Harlequin FC'],
    ['Kabras Sugar RFC','Daystar Falcons'],
    ['KCB Rugby','Nakuru RFC'],
    ['KU Blak Blad','Menengai Oilers'],
    ['Nondescripts RFC','Strathmore Leos'],
  ]],
  ['Gameweek 11', '2027-03-06', [
    ['Nondescripts RFC','JKUAT Cougars'],
    ['Strathmore Leos','KU Blak Blad'],
    ['Menengai Oilers','KCB Rugby'],
    ['Nakuru RFC','Kabras Sugar RFC'],
    ['Daystar Falcons','Mwamba RFC'],
    ['Kenya Harlequin FC','Impala RFC'],
  ]],
  ['Gameweek 12', '2027-03-13', [
    ['JKUAT Cougars','Kenya Harlequin FC'],
    ['Impala RFC','Daystar Falcons'],
    ['Mwamba RFC','Nakuru RFC'],
    ['Kabras Sugar RFC','Menengai Oilers'],
    ['KCB Rugby','Strathmore Leos'],
    ['KU Blak Blad','Nondescripts RFC'],
  ]],
]

async function run() {
  console.log('Adding missing Kenya Cup (Men) fixtures...')

  const sportRes = await payload.find({ collection: 'sports', where: { name: { like: 'Rugby' } } })
  const sportId = sportRes.docs[0]?.id

  const compRes = await payload.find({ collection: 'competitions', where: { name: { equals: 'Kenya Cup' } } })
  const comp = compRes.docs[0]
  if (!comp) { console.error('Kenya Cup competition not found'); process.exit(1) }

  const teamsRes = await payload.find({ collection: 'teams', limit: 1000, depth: 0 })
  const teamMap = new Map()
  teamsRes.docs.forEach(t => teamMap.set(t.name.trim().toLowerCase(), t.id))

  const existingRes = await payload.find({
    collection: 'matches',
    where: { competition: { equals: comp.id } },
    limit: 2000, depth: 0,
  })
  const existingKeys = new Set()
  for (const m of existingRes.docs) {
    const date = (m.kickoff || '').split('T')[0]
    const h = typeof m.homeTeam === 'object' ? m.homeTeam?.id : m.homeTeam
    const a = typeof m.awayTeam === 'object' ? m.awayTeam?.id : m.awayTeam
    if (h && a && date) {
      existingKeys.add(`${h}|${a}|${date}`)
      existingKeys.add(`${a}|${h}|${date}`)
    }
  }

  let created = 0, skipped = 0, errors = 0
  const missingTeams = new Set()

  for (const [round, date, pairs] of schedule) {
    console.log(`\n[${round}] ${date}`)
    for (const [homeRaw, awayRaw] of pairs) {
      const homeName = canon(homeRaw)
      const awayName = canon(awayRaw)
      const homeId = teamMap.get(homeName.toLowerCase())
      const awayId = teamMap.get(awayName.toLowerCase())

      if (!homeId) { console.error(`  Team not found: ${homeRaw} (tried ${homeName})`); missingTeams.add(homeRaw); errors++; continue }
      if (!awayId) { console.error(`  Team not found: ${awayRaw} (tried ${awayName})`); missingTeams.add(awayRaw); errors++; continue }

      const k  = `${homeId}|${awayId}|${date}`
      const rk = `${awayId}|${homeId}|${date}`
      const reverseIsExisting = existingKeys.has(rk) && !existingKeys.has(k)
      if (existingKeys.has(k) || reverseIsExisting) {
        console.log(`  skip${reverseIsExisting ? ' (reverse exists)' : ''}: ${homeName} vs ${awayName}`)
        skipped++
        continue
      }

      try {
        await payload.create({
          collection: 'matches',
          data: {
            competition: comp.id,
            homeTeam: homeId,
            awayTeam: awayId,
            home: homeName,
            away: awayName,
            kickoff: `${date}${KO}`,
            status: 'scheduled',
            round: round,
            sport: sportId,
          },
          overrideAccess: true,
          context: { skipHooks: true, skipDraftLineups: true, skipStadiumCheck: true },
        })
        console.log(`  created: ${homeName} vs ${awayName}`)
        existingKeys.add(k)
        existingKeys.add(rk)
        created++
      } catch (err) {
        console.error(`  FAILED ${homeName} vs ${awayName}: ${err.message}`)
        errors++
      }
    }
  }

  console.log('\nDone.')
  console.log(`  Created:  ${created}`)
  console.log(`  Skipped:  ${skipped}`)
  console.log(`  Errors:   ${errors}`)
  if (missingTeams.size > 0) console.log(`  Missing teams: ${[...missingTeams].join(', ')}`)

  process.exit(errors > 0 ? 1 : 0)
}

run().catch(e => { console.error(e); process.exit(1) })
