import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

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

const DAY = (d) => new Date(d + 'T12:00:00+03:00').toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'Africa/Nairobi' })
const pad = (s, n) => String(s).padEnd(n)

async function main() {
  const comp = (await payload.find({ collection: 'competitions', where: { name: { equals: 'Kenya Cup' } } })).docs[0]
  if (!comp) { console.error('Kenya Cup competition not found'); process.exit(1) }

  const db = await payload.find({
    collection: 'matches',
    where: { competition: { equals: comp.id } },
    limit: 500, depth: 1,
  })

  const dbByKey = new Map()
  for (const m of db.docs) {
    const date = (m.kickoff || '').split('T')[0]
    const h = canon(typeof m.homeTeam === 'object' ? m.homeTeam?.name : m.home)
    const a = canon(typeof m.awayTeam === 'object' ? m.awayTeam?.name : m.away)
    dbByKey.set(`${h}|${a}|${date}`, m)
  }

  console.log('=== KENYA CUP (MEN) 2026/27 - AUDIT ===\n')
  console.log(`Competition:  ${comp.name} (id=${comp.id}, season=${comp.season ?? '(unset)'}, format=${comp.format}, gender=${comp.gender})`)
  console.log(`DB total:     ${db.docs.length} / 66\n`)

  let totalMissing = 0, totalPresent = 0
  const missingList = []
  const noStadiumList = []
  const homeCount = new Map(), awayCount = new Map()
  const allTeams = new Set()

  for (const [week, date, pairs] of schedule) {
    const rows = []
    let missingThisWeek = 0
    for (const [h0, a0] of pairs) {
      const h = canon(h0), a = canon(a0)
      allTeams.add(h); allTeams.add(a)
      const m = dbByKey.get(`${h}|${a}|${date}`)
      if (m) {
        const st = typeof m.stadium === 'object' && m.stadium ? m.stadium.name : null
        const time = new Date(m.kickoff).toLocaleTimeString('en-GB', { timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit' })
        const storedHome = m.home || h
        const storedAway = m.away || a
        const homeLabel = canon(storedHome) === h ? h : `${h} [${storedHome}]`
        const awayLabel = canon(storedAway) === a ? a : `${a} [${storedAway}]`
        rows.push({ ok: true, time, home: homeLabel, away: awayLabel, stadium: st, id: m.id })
        if (!st) noStadiumList.push({ week, date, home: h, away: a, id: m.id })
        homeCount.set(h, (homeCount.get(h) || 0) + 1)
        awayCount.set(a, (awayCount.get(a) || 0) + 1)
        totalPresent++
      } else {
        rows.push({ ok: false, home: h, away: a })
        missingList.push({ week, date, home: h, away: a })
        totalMissing++
        missingThisWeek++
      }
    }

    const status = missingThisWeek === 0 ? '[6/6] OK' : `[${6 - missingThisWeek}/6]  !! ${missingThisWeek} MISSING`
    console.log(`\n-- ${week} - ${date} (${DAY(date)}) ${status} --`)
    for (const r of rows) {
      if (r.ok) {
        console.log(`  [+] ${r.time}  ${pad(r.home, 20)} v ${pad(r.away, 20)} @ ${r.stadium || '(no stadium)'}`)
      } else {
        console.log(`  [x]  --   ${pad(r.home, 20)} v ${pad(r.away, 20)}    <- MISSING`)
      }
    }
  }

  // Extras
  const scheduleKeys = new Set()
  for (const [, date, pairs] of schedule)
    for (const [h0, a0] of pairs)
      scheduleKeys.add(`${canon(h0)}|${canon(a0)}|${date}`)
  const extras = []
  for (const [key, m] of dbByKey) {
    if (!scheduleKeys.has(key)) {
      const date = (m.kickoff || '').split('T')[0]
      const h = canon(typeof m.homeTeam === 'object' ? m.homeTeam?.name : m.home)
      const a = canon(typeof m.awayTeam === 'object' ? m.awayTeam?.name : m.away)
      extras.push({ date, home: h, away: a, round: m.round, id: m.id })
    }
  }

  console.log(`\n=== MISSING FROM DB (${missingList.length}) ===`)
  if (!missingList.length) console.log('  (none)')
  else for (const m of missingList) console.log(`  ${pad(m.week, 12)} ${m.date}  ${m.home} v ${m.away}`)

  console.log(`\n=== IN DB BUT NOT IN SCHEDULE (${extras.length}) ===`)
  if (!extras.length) console.log('  (none)')
  else for (const e of extras) console.log(`  id=${e.id}  ${e.date}  ${e.home} v ${e.away}  [round=${e.round}]`)

  console.log(`\n=== FIXTURES MISSING A STADIUM (${noStadiumList.length}) ===`)
  if (!noStadiumList.length) console.log('  (none)')
  else for (const n of noStadiumList) console.log(`  ${pad(n.week, 12)} ${n.date}  ${n.home} v ${n.away}  (id=${n.id})`)

  console.log(`\n=== HOME / AWAY LEGS ===`)
  console.log(`  ${'Team'.padEnd(22)} Home  Away  Total`)
  const sorted = [...allTeams].sort((x, y) => {
    const hx = homeCount.get(x) || 0, hy = homeCount.get(y) || 0
    return hx !== hy ? hy - hx : x.localeCompare(y)
  })
  let sumH = 0, sumA = 0
  for (const t of sorted) {
    const hc = homeCount.get(t) || 0, ac = awayCount.get(t) || 0
    sumH += hc; sumA += ac
    console.log(`  ${t.padEnd(22)} ${String(hc).padStart(4)}  ${String(ac).padStart(4)}  ${String(hc + ac).padStart(5)}`)
  }
  console.log(`  ${'TOTAL'.padEnd(22)} ${String(sumH).padStart(4)}  ${String(sumA).padStart(4)}  ${String(sumH + sumA).padStart(5)}`)

  console.log('\n=== SUMMARY ===')
  console.log(`  DB total:     ${db.docs.length} / 66`)
  console.log(`  Present:      ${totalPresent}`)
  console.log(`  Missing:      ${totalMissing}`)
  console.log(`  Extras:       ${extras.length}`)
  console.log(`  No stadium:   ${noStadiumList.length}`)
}
main().catch((e) => { console.error(e); process.exit(1) })