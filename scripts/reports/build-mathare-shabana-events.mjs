import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const MATHARE_XI = [
  { shirt: 27, name: 'Valentine Khwaka' }, { shirt: 23, name: 'Wincate Kaari' },
  { shirt: 18, name: 'Marline Atieno' }, { shirt: 22, name: 'Wilkister Simiyu' },
  { shirt: 15, name: 'Bevarline Awuor' }, { shirt: 17, name: 'Veronicah Nyambura' },
  { shirt: 6, name: 'Brenda Onyango' }, { shirt: 9, name: 'Mitshel Waithera' },
  { shirt: 10, name: 'Jerrine Adhiambo' }, { shirt: 14, name: 'Seline Achieng' },
  { shirt: 5, name: 'Shalin Otieno' }
]
const MATHARE_SUBS = [
  { shirt: 36, name: 'Ivy Makokha' }, { shirt: 16, name: 'Mellisa Akinyi' },
  { shirt: 29, name: 'Tabitha Wambui' }, { shirt: 28, name: 'Benedete Oluoch' },
  { shirt: 25, name: 'Clotilda Auma' }, { shirt: 8, name: 'Sylvia Otieno' },
  { shirt: 21, name: 'Gladwell Musungu' }
]

const SHABANA_XI = [
  { shirt: 40, name: 'Kathuruh' }, { shirt: 7, name: 'Majorine' },
  { shirt: 27, name: 'Kurgat' }, { shirt: 17, name: 'Ondiba' },
  { shirt: 45, name: 'Hellen' }, { shirt: 22, name: 'Njeri' },
  { shirt: 35, name: 'Akinyi' }, { shirt: 10, name: 'Nanyama' },
  { shirt: 19, name: 'Mmbohi' }, { shirt: 12, name: 'Ondieki' },
  { shirt: 23, name: 'Wanjala' }
]
const SHABANA_SUBS = [
  { shirt: 1, name: 'Kolek' }, { shirt: 9, name: 'Vashty' },
  { shirt: 24, name: 'Kiyondi' }, { shirt: 14, name: 'Mogere' },
  { shirt: 15, name: 'Herine' }, { shirt: 27, name: 'Husna' }, 
  { shirt: 10, name: 'Machuka' } 
]

const EVENTS = [
  { minute: 48, type: 'sub', team: 'mathare', off: 'Brenda Onyango', on: 'Benedete Oluoch' },
  { minute: 60, type: 'sub', team: 'shabana', off: 'Purity Akinyi', on: 'Christine Machuka' },
  { minute: 66, type: 'sub', team: 'mathare', off: 'Benedete Oluoch', on: 'Tabitha Wambui' },
  { minute: 66, type: 'sub', team: 'mathare', off: 'Wilkister Simiyu', on: 'Clotilda Auma' },
  { minute: 76, type: 'yellow', team: 'mathare', player: 'Tabitha Wambui' },
  { minute: 82, type: 'sub', team: 'mathare', off: 'Mitshel Waithera', on: 'Gladwell Musungu' },
  { minute: 88, type: 'yellow', team: 'mathare', player: 'Beverlyn Awour' }
]

const cleanName = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

async function main() {
  console.log(APPLY ? '=== BUILDING MATHARE vs SHABANA MATCH ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  const matches = await payload.find({
    collection: 'matches',
    where: { and: [{ label: { like: 'Mathare' } }, { label: { like: 'Shabana' } }] },
    sort: '-kickoff',
    depth: 1,
    limit: 1
  })

  const match = matches.docs[0]
  if (!match) { console.error('❌ Match not found.'); process.exit(1) }
  
  const homeTeam = match.homeTeam
  const awayTeam = match.awayTeam
  const mathareIsHome = cleanName(homeTeam.name).includes('mathare')
  
  console.log(`Found Match: ${match.label} (${match.status})`)
  console.log(`Mathare is ${mathareIsHome ? 'HOME' : 'AWAY'}\n`)

  const processSide = async (team, side, xi, subs) => {
    console.log(`--- Processing ${side.toUpperCase()}: ${team.name} ---`)
    
    const dbPlayers = (await payload.find({ collection: 'squad-players', where: { team: { equals: team.id } }, limit: 200 })).docs
    const squadIds = []

    const processPlayer = async (p, index, isSub) => {
      let finalPlayer = dbPlayers.find(x => x.shirtNumber === p.shirt)

      // CRITICAL FIX: If we already used this player in the lineup, create a new one.
      if (finalPlayer && squadIds.includes(finalPlayer.id)) {
         console.log(`   ⚠️ #${p.shirt} already used by "${finalPlayer.name}". Creating new record for "${p.name}" without a shirt number.`)
         finalPlayer = null
      }

      if (finalPlayer) {
        console.log(`   ✅ #${p.shirt} -> DB "${finalPlayer.name}"`)
      } else {
        console.log(`   ➕ Creating: "${p.name}" ${finalPlayer ? '' : ''}`)
        if (APPLY) {
          try {
            finalPlayer = await payload.create({
              collection: 'squad-players',
              data: { 
                name: p.name, 
                team: team.id, 
                position: index === 0 && !isSub ? 'GK' : null, 
                nationality: 'Kenyan', 
                gender: 'female', 
                // Only assign the shirt number if it's not a duplicate
                ...(squadIds.length === 0 || !dbPlayers.find(x => x.shirtNumber === p.shirt) ? { shirtNumber: p.shirt } : {})
              },
              overrideAccess: true
            })
            dbPlayers.push(finalPlayer)
          } catch (e) {
             console.log(`      ⚠️ Failed: ${e.message}`)
          }
        } else {
          finalPlayer = { id: -1, name: p.name }
        }
      }
      if (finalPlayer) squadIds.push(finalPlayer.id)
    }

    for (let i = 0; i < xi.length; i++) await processPlayer(xi[i], i, false)
    for (let i = 0; i < subs.length; i++) await processPlayer(subs[i], i, true)

    const existingLineup = await payload.find({
      collection: 'lineups',
      where: { and: [{ match: { equals: match.id } }, { side: { equals: side } }] },
      limit: 1
    })

    const gkId = squadIds[0]
    const starterIds = squadIds.slice(1, 11)
    const subIds = squadIds.slice(11)

    const lineupData = {
      match: match.id,
      side: side,
      goalkeeper: gkId,
      starting: starterIds.map(id => ({ player: id })),
      substitutes: subIds.map(id => ({ player: id })),
      complete: true
    }

    if (APPLY) {
      if (existingLineup.docs.length > 0) {
        await payload.update({
          collection: 'lineups',
          id: existingLineup.docs[0].id,
          data: lineupData,
          overrideAccess: true,
          context: { skipLineupCopy: true }
        })
        console.log(`   ✅ Updated lineup.`)
      } else {
        await payload.create({
          collection: 'lineups',
          data: lineupData,
          overrideAccess: true,
          context: { skipLineupCopy: true }
        })
        console.log(`   ✅ Created lineup.`)
      }
    }
    console.log('')
    return squadIds
  }

  const mathareIds = await processSide(mathareIsHome ? homeTeam : awayTeam, mathareIsHome ? 'home' : 'away', MATHARE_XI, MATHARE_SUBS)
  const shabanaIds = await processSide(mathareIsHome ? awayTeam : homeTeam, mathareIsHome ? 'away' : 'home', SHABANA_XI, SHABANA_SUBS)

  console.log(`--- Building Events ---`)
  const newEvents = []
  
  const getPlayerId = (name, teamKey) => {
    const pool = teamKey === 'mathare' ? MATHARE_XI.concat(MATHARE_SUBS) : SHABANA_XI.concat(SHABANA_SUBS)
    const poolIds = teamKey === 'mathare' ? mathareIds : shabanaIds
    
    let target = cleanName(name)
    if (target === 'purity akinyi') target = 'akinyi'
    if (target === 'christine machuka') target = 'machuka'
    if (target === 'beverlyn awour') target = 'bevarline awuor'
    if (target === 'mitchell waithera') target = 'mitshel waithera'
    
    const index = pool.findIndex(p => cleanName(p.name).includes(target) || target.includes(cleanName(p.name)))
    return index >= 0 ? poolIds[index] : null
  }

  for (const ev of EVENTS) {
    const teamId = ev.team === 'mathare' ? (mathareIsHome ? homeTeam.id : awayTeam.id) : (mathareIsHome ? awayTeam.id : homeTeam.id)
    
    if (ev.type === 'sub') {
      const offId = getPlayerId(ev.off, ev.team)
      const onId = getPlayerId(ev.on, ev.team)
      
      if (offId && onId) {
        console.log(`   🔄 ${ev.minute}': ${ev.team} | ${ev.off} -> ${ev.on}`)
        newEvents.push({ type: 'sub', teamRef: teamId, playerRef: onId, offRef: offId, minute: ev.minute })
      } else {
        console.log(`   ❌ Skipping ${ev.minute}': Could not resolve ${ev.off} or ${ev.on}`)
      }
    } else if (ev.type === 'yellow') {
      const pId = getPlayerId(ev.player, ev.team)
      if (pId) {
        console.log(`   🟨 ${ev.minute}': ${ev.team} | ${ev.player}`)
        newEvents.push({ type: 'yellow', teamRef: teamId, playerRef: pId, minute: ev.minute })
      } else {
        console.log(`   ❌ Skipping ${ev.minute}': Could not resolve ${ev.player}`)
      }
    }
  }

  console.log(`\n--- Saving Events ---`)
  const currentEvents = match.events || []
  
  const eventsToAdd = newEvents.filter(ne => {
    return !currentEvents.some(ce => 
      ce.type === ne.type && ce.minute === ne.minute && 
      (String(typeof ce.playerRef === 'object' ? ce.playerRef.id : ce.playerRef) === String(ne.playerRef) || 
       String(typeof ce.offRef === 'object' ? ce.offRef.id : ce.offRef) === String(ne.offRef))
    )
  })

  if (APPLY && eventsToAdd.length > 0) {
    await payload.update({
      collection: 'matches',
      id: match.id,
      data: { events: [...currentEvents, ...eventsToAdd] },
      overrideAccess: true
    })
    console.log(`✅ Added ${eventsToAdd.length} events to match.`)
  } else if (!APPLY) {
    console.log(`[DRY] Would add ${eventsToAdd.length} events to match.`)
  } else {
    console.log(`⏭️ No new events to add.`)
  }

  console.log(`\n=== SUMMARY ===`)
  console.log(`Run with --apply to write changes.`)
}

main().catch(e => { console.error(e); process.exit(1) })