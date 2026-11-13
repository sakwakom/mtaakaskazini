import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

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
const canon = (n) => NAME_MAP[(n || '').trim().toLowerCase()] || (n || '').trim()

const schedule = [
  ['Gameweek 1',  '2026-11-21', [['JKUAT Cougars','Nakuru RFC'],['Daystar Falcons','Menengai Oilers'],['Kenya Harlequin FC','Strathmore Leos'],['Impala RFC','Nondescripts'],['Mwamba RFC','KU Blak Blad'],['Kabras Sugar RFC','KCB Rugby']]],
  ['Gameweek 2',  '2026-11-28', [['KCB Rugby','JKUAT Cougars'],['KU Blak Blad','Kabras Sugar RFC'],['Nondescripts RFC','Mwamba RFC'],['Strathmore Leos','Impala RFC'],['Menengai Oilers','Kenya Harlequin FC'],['Nakuru RFC','Daystar Falcons']]],
  ['Gameweek 3',  '2026-12-05', [['JKUAT Cougars','Daystar Falcons'],['Kenya Harlequin FC','Nakuru RFC'],['Impala RFC','Menengai Oilers'],['Mwamba RFC','Strathmore Leos'],['Kabras Sugar RFC','Nondescripts RFC'],['KCB Rugby','KU Blak Blad']]],
  ['Gameweek 5',  '2027-01-09', [['KU Blak Blad','JKUAT Cougars'],['Nondescripts RFC','KCB Rugby'],['Strathmore Leos','Kabras Sugar RFC'],['Menengai Oilers','Mwamba RFC'],['Nakuru RFC','Impala RFC'],['Daystar Falcons','Kenya Harlequin FC']]],
  ['Gameweek 6',  '2027-01-16', [['Kabras Sugar RFC','JKUAT Cougars'],['KCB Rugby','Mwamba RFC'],['KU Blak Blad','Impala RFC'],['Nondescripts RFC','Kenya Harlequin FC'],['Strathmore Leos','Daystar Falcons'],['Menengai Oilers','Nakuru RFC']]],
  ['Gameweek 7',  '2027-01-30', [['Menengai Oilers','JKUAT Cougars'],['Nakuru RFC','Strathmore Leos'],['Daystar Falcons','Nondescripts RFC'],['Kenya Harlequin FC','KU Blak Blad'],['Impala RFC','KCB Rugby'],['Mwamba RFC','Kabras Sugar RFC']]],
  ['Gameweek 8',  '2027-02-06', [['JKUAT Cougars','Mwamba RFC'],['Kabras Sugar RFC','Impala RFC'],['KCB Rugby','Kenya Harlequins'],['KU Blak Blad','Daystar Falcons'],['Nondescripts RFC','Nakuru RFC'],['Strathmore Leos','Menengai Oilers']]],
  ['Gameweek 9',  '2027-02-20', [['Strathmore Leos','JKUAT Cougars'],['Menengai Oilers','Nondescripts'],['Nakuru RFC','KU Blak Blad'],['Daystar Falcons','KCB Rugby'],['Kenya Harlequin FC','Kabras Sugar RFC'],['Impala RFC','Mwamba RFC']]],
  ['Gameweek 10', '2027-02-27', [['JKUAT Cougars','Impala RFC'],['Mwamba RFC','Kenya Harlequin FC'],['Kabras Sugar RFC','Daystar Falcons'],['KCB Rugby','Nakuru RFC'],['KU Blak Blad','Menengai Oilers'],['Nondescripts RFC','Strathmore Leos']]],
  ['Gameweek 11', '2027-03-06', [['Nondescripts RFC','JKUAT Cougars'],['Strathmore Leos','KU Blak Blad'],['Menengai Oilers','KCB Rugby'],['Nakuru RFC','Kabras Sugar RFC'],['Daystar Falcons','Mwamba RFC'],['Kenya Harlequin FC','Impala RFC']]],
  ['Gameweek 12', '2027-03-13', [['JKUAT Cougars','Kenya Harlequin FC'],['Impala RFC','Daystar Falcons'],['Mwamba RFC','Nakuru RFC'],['Kabras Sugar RFC','Menengai Oilers'],['KCB Rugby','Strathmore Leos'],['KU Blak Blad','Nondescripts RFC']]],
]

const payload = await getPayload({ config })

function teamNames(m, idToName) {
  const hId = typeof m.homeTeam === 'object' ? m.homeTeam?.id : m.homeTeam
  const aId = typeof m.awayTeam === 'object' ? m.awayTeam?.id : m.awayTeam
  const h = m.home || idToName.get(hId) || '?'
  const a = m.away || idToName.get(aId) || '?'
  return { h: canon(h), a: canon(a) }
}

async function run() {
  const comp = (await payload.find({ collection: 'competitions', where: { name: { equals: 'Kenya Cup' } } })).docs[0]
  if (!comp) { console.error('Kenya Cup not found'); process.exit(1) }

  const teamsRes = await payload.find({ collection: 'teams', limit: 1000, depth: 0 })
  const idToName = new Map()
  for (const t of teamsRes.docs) idToName.set(t.id, t.name.trim())

  const all = await payload.find({ collection: 'matches', where: { competition: { equals: comp.id } }, limit: 2000, depth: 0 })

  const authMap = new Map()
  for (const [round, date, pairs] of schedule) {
    for (const [h0, a0] of pairs) {
      const h = canon(h0), a = canon(a0)
      authMap.set(`${h}|${a}|${date}`, { round, date, home: h, away: a })
    }
  }

  // ── 1. Status breakdown ────────────────────────────────────────────────
  const byStatus = {}
  for (const m of all.docs) byStatus[m.status] = (byStatus[m.status] || 0) + 1

  // ── 2. Classify each DB row against schedule ───────────────────────────
  const perfect = []
  const wrongRound = []
  const notInSchedule = []
  for (const m of all.docs) {
    const date = (m.kickoff || '').split('T')[0]
    const { h, a } = teamNames(m, idToName)
    const exp = authMap.get(`${h}|${a}|${date}`)
    if (!exp) notInSchedule.push({ m, h, a, date })
    else if (exp.round !== m.round) wrongRound.push({ m, h, a, date, exp })
    else perfect.push({ m, h, a, date })
  }

  // ── 3. Missing from DB (schedule rows with no matching DB row of ANY status)
  const dbKeys = new Set()
  for (const m of all.docs) {
    const date = (m.kickoff || '').split('T')[0]
    const { h, a } = teamNames(m, idToName)
    dbKeys.add(`${h}|${a}|${date}`)
  }
  const missing = []
  for (const [key, item] of authMap) if (!dbKeys.has(key)) missing.push(item)

  // ── 4. Scheduled-only view ────────────────────────────────────────────
  const scheduled = all.docs.filter(m => m.status === 'scheduled')
  let schedPerfect = 0, schedWrong = 0, schedExtra = 0
  for (const m of scheduled) {
    const date = (m.kickoff || '').split('T')[0]
    const { h, a } = teamNames(m, idToName)
    const exp = authMap.get(`${h}|${a}|${date}`)
    if (!exp) schedExtra++
    else if (exp.round !== m.round) schedWrong++
    else schedPerfect++
  }

  // ── Report ────────────────────────────────────────────────────────────
  console.log('═══════════════════════════════════════════════')
  console.log(' KENYA CUP (MEN) AUDIT')
  console.log('═══════════════════════════════════════════════')
  console.log(`Schedule target:        ${authMap.size} fixtures`)
  console.log(`DB rows (all statuses): ${all.docs.length}`)
  console.log(`  by status:`)
  for (const [s, n] of Object.entries(byStatus)) console.log(`    ${s.padEnd(12)} ${n}`)
  console.log('')
  console.log(`DB breakdown vs schedule:`)
  console.log(`  perfect (home|away|date+round match): ${perfect.length}`)
  console.log(`  wrong round label:                    ${wrongRound.length}`)
  console.log(`  not in schedule at all:               ${notInSchedule.length}`)
  console.log('')
  console.log(`Scheduled-only (${scheduled.length} rows):`)
  console.log(`  scheduled & matching schedule:        ${schedPerfect}`)
  console.log(`  scheduled but wrong round:            ${schedWrong}`)
  console.log(`  scheduled but not in schedule:        ${schedExtra}`)
  console.log('')
  console.log(`MISSING from DB: ${missing.length}`)
  for (const x of missing) console.log(`  ✗ ${x.round}  ${x.home} vs ${x.away}  (${x.date})`)

  if (wrongRound.length > 0) {
    console.log(`\nWRONG ROUND (data fixable via update):`)
    for (const d of wrongRound) console.log(`  ✗ ${d.h} vs ${d.a} (${d.date}): DB="${d.round}" expected="${d.exp.round}" status=${d.m.status}`)
  }
  if (notInSchedule.length > 0) {
    console.log(`\nNOT IN SCHEDULE (extra fixtures):`)
    for (const d of notInSchedule) console.log(`  ✗ ${d.h} vs ${d.a} (${d.date}) [${d.round}] status=${d.m.status}`)
  }

  // ── 5. Diagnostic for the failing fixture date ────────────────────────
  console.log('\n═══════════════════════════════════════════════')
  console.log(' DIAGNOSTIC: everything on 2026-12-05')
  console.log('  (the date Kenya Harlequins vs Nakuru keeps failing)')
  console.log('═══════════════════════════════════════════════')
  const dayStart = new Date('2026-12-05T00:00:00+03:00').toISOString()
  const dayEnd   = new Date('2026-12-05T23:59:59+03:00').toISOString()
  const dayMatches = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { kickoff: { greater_than_equal: dayStart } },
        { kickoff: { less_than_equal: dayEnd } },
      ],
    },
    limit: 200, depth: 2,
  })
  if (dayMatches.docs.length === 0) {
    console.log('  (no matches on that date in DB at all)')
  } else {
    for (const o of dayMatches.docs) {
      const vName = typeof o.venue === 'object' ? o.venue?.name : (o.venue || '?')
      const cName = typeof o.competition === 'object' ? o.competition?.name : (o.competition || '?')
      const hName = typeof o.homeTeam === 'object' ? o.homeTeam?.name : o.home
      const aName = typeof o.awayTeam === 'object' ? o.awayTeam?.name : o.away
      console.log(`  ${o.kickoff}  ${hName} vs ${aName}`)
      console.log(`      comp="${cName}"  venue="${vName}"  status=${o.status}  round="${o.round}"`)
    }
  }

  console.log('\n───────────────────────────────────────────────')
  console.log('Summary:')
  console.log(`  DB fixtures in Kenya Cup:  ${all.docs.length}`)
  console.log(`  Of those, scheduled:       ${scheduled.length}`)
  console.log(`  Still missing from list:   ${missing.length}`)
  console.log('───────────────────────────────────────────────')
}

run().catch(e => { console.error(e); process.exit(1) })
