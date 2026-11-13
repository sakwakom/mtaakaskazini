import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const KO = 'T16:00:00+03:00'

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

async function run() {
  console.log(APPLY ? '=== APPLYING ===\n' : '=== DRY RUN ===\n')

  const comp = (await payload.find({ collection: 'competitions', where: { name: { equals: 'Kenya Cup' } } })).docs[0]
  if (!comp) { console.error('Kenya Cup not found'); process.exit(1) }
  const sportId = (await payload.find({ collection: 'sports', where: { name: { like: 'Rugby' } } })).docs[0]?.id

  const teamsRes = await payload.find({ collection: 'teams', limit: 1000, depth: 0 })
  const teamMap = new Map(); const idToName = new Map()
  for (const t of teamsRes.docs) { teamMap.set(t.name.trim().toLowerCase(), t.id); idToName.set(t.id, t.name.trim()) }

  const existing = await payload.find({ collection: 'matches', where: { competition: { equals: comp.id } }, limit: 2000, depth: 0 })

  const authMap = new Map()
  for (const [round, date, pairs] of schedule) {
    for (const [h0, a0] of pairs) {
      const h = canon(h0), a = canon(a0)
      authMap.set(`${h}|${a}|${date}`, { round, date, home: h, away: a })
    }
  }

  const keep = []; const del = []
  for (const m of existing.docs) {
    const date = (m.kickoff || '').split('T')[0]
    const rawH = m.home || idToName.get(typeof m.homeTeam === 'object' ? m.homeTeam?.id : m.homeTeam) || '?'
    const rawA = m.away || idToName.get(typeof m.awayTeam === 'object' ? m.awayTeam?.id : m.awayTeam) || '?'
    const h = canon(rawH), a = canon(rawA)
    const exp = authMap.get(`${h}|${a}|${date}`)
    if (exp && exp.round === m.round) keep.push({ m, h, a, date })
    else del.push({ m, h, a, date, round: m.round, exp })
  }

  const toCreate = []
  for (const [key, item] of authMap) {
    if (!keep.some(k => `${k.h}|${k.a}|${k.date}` === key)) toCreate.push(item)
  }

  console.log(`DB fixtures:   ${existing.docs.length}`)
  console.log(`Target total:  ${authMap.size}`)
  console.log(`Keep:          ${keep.length}`)
  console.log(`Delete:        ${del.length}`)
  for (const d of del) {
    const reason = !d.exp
      ? (authMap.has(`${d.a}|${d.h}|${d.date}`) ? 'reversed home/away' : 'not in schedule')
      : `wrong round "${d.round}" -> "${d.exp.round}"`
    console.log(`  DEL  ${d.h} vs ${d.a} (${d.date}) [${d.round}]: ${reason}`)
  }
  console.log(`Create:        ${toCreate.length}`)
  for (const c of toCreate) console.log(`  NEW  ${c.home} vs ${c.away} (${c.date}) ${c.round}`)

  if (!APPLY) { console.log('\nDry run only.'); process.exit(0) }

  console.log('\n--- Deleting ---')
  let dOk = 0, dFail = 0
  for (const d of del) {
    try {
      await payload.delete({ collection: 'matches', id: d.m.id, overrideAccess: true })
      console.log(`  DELETED ${d.h} vs ${d.a}`)
      dOk++
    } catch (err) { console.error(`  FAILED delete ${d.h} vs ${d.a}: ${err.message}`); dFail++ }
  }

  console.log('\n--- Creating ---')
  let cOk = 0, cFail = 0
  const kickoffFails = []
  for (const c of toCreate) {
    const homeId = teamMap.get(c.home.toLowerCase())
    const awayId = teamMap.get(c.away.toLowerCase())
    if (!homeId || !awayId) { console.error(`  FAILED team lookup: ${c.home} vs ${c.away}`); cFail++; continue }
    try {
      await payload.create({
        collection: 'matches',
        data: { competition: comp.id, homeTeam: homeId, awayTeam: awayId, home: c.home, away: c.away,
          kickoff: `${c.date}${KO}`, status: 'scheduled', round: c.round, sport: sportId },
        overrideAccess: true,
        context: { skipHooks: true, skipDraftLineups: true, skipStadiumCheck: true },
      })
      console.log(`  CREATED ${c.home} vs ${c.away} (${c.round})`)
      cOk++
    } catch (err) {
      console.error(`  FAILED ${c.home} vs ${c.away}: ${err.message}`)
      if (err.message.toLowerCase().includes('kickoff')) kickoffFails.push(c)
      cFail++
    }
  }

  console.log(`\n=== Summary ===`)
  console.log(`  Deleted: ${dOk}  (fail ${dFail})`)
  console.log(`  Created: ${cOk}  (fail ${cFail})`)

  if (kickoffFails.length > 0) {
    console.log(`\nKickoff failures on: ${kickoffFails.map(c => `${c.home} vs ${c.away} (${c.date})`).join(', ')}`)
    for (const c of kickoffFails) {
      const others = await payload.find({ collection: 'matches', where: { kickoff: { like: `${c.date}%` } }, limit: 50, depth: 1 })
      console.log(`  Others on ${c.date}:`)
      if (others.docs.length === 0) console.log(`    (none)`)
      others.docs.forEach(o => {
        const v = typeof o.venue === 'object' ? o.venue?.name : o.venue
        console.log(`    - ${o.home} vs ${o.away} @ ${o.kickoff} venue=${v || '?'}`)
      })
    }
  }

  process.exit(cFail + dFail > 0 ? 1 : 0)
}
run().catch(e => { console.error(e); process.exit(1) })
