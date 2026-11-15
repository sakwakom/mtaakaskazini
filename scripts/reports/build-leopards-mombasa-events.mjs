import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

// --- DATA FROM TABLE ---
const AFC_EVENTS = [
  { minute: 41, type: 'goal', player: 'Ceesay Musa', assist: 'Samuel Mbaja Semo' },
  { minute: 44, type: 'yellow', player: 'Fredrick Alushula' },
  { minute: 45, type: 'sub', off: 'Ronald Bebeto Sichenje', on: 'Taddeo Lwanga' },
  { minute: 60, type: 'yellow', player: 'Musa Oundo' },
  { minute: 70, type: 'sub', off: 'Ceesay Musa', on: 'Elias Muriuki Mugane' },
  { minute: 70, type: 'sub', off: 'Tyson Otieno', on: 'Victor Otieno' },
  { minute: 71, type: 'sub', off: 'Julius Masaba', on: 'James Kinyanjui' },
  { minute: 76, type: 'sub', off: 'Adama Kanteh', on: 'Bonface Kweyu Munyendo' }
]

const MOMBASA_EVENTS = [
  { minute: 45, type: 'sub', off: 'Rodgers Oporia Angal', on: 'Kelvin Okoth' },
  { minute: 49, type: 'yellow', player: 'Adeyemi Mogbademu' },
  { minute: 58, type: 'sub', off: 'Peter Abiola', on: 'Christian Marambo Lubulu' },
  { minute: 64, type: 'yellow', player: 'Jackson Watee' },
  { minute: 68, type: 'sub', off: 'Brian Odhiambo', on: 'Steve Austin Nyagol' },
  { minute: 68, type: 'sub', off: 'Adeyemi Mogbademu', on: 'Rashidi Shentembo Waziri' },
  { minute: 68, type: 'sub', off: 'Ramadhan Mwako Hamisi', on: 'Brian Odhiambo' },
  { minute: 85, type: 'sub', off: 'Neville Etabale Amwai', on: 'Laban Otieno' }
]

const cleanName = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

function levenshtein(a, b) {
  const m = a.length, n = b.length
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i-1] === b[j-1] ? dp[i-1][j-1] : 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1])
  return dp[m][n]
}

function findPlayer(name, dbPlayers) {
  if (!name) return null
  const target = cleanName(name)
  
  // 1. Exact
  let match = dbPlayers.find(p => cleanName(p.name) === target)
  if (match) return match
  
  // 2. Contains
  match = dbPlayers.find(p => cleanName(p.name).includes(target))
  if (match) return match

  // 3. Word matching
  const targetWords = target.split(' ').filter(w => w.length > 2)
  let bestMatch = null
  let bestScore = 0
  for (const p of dbPlayers) {
    const dbWords = cleanName(p.name).split(' ')
    let score = 0
    for (const tw of targetWords) {
      if (dbWords.some(dw => dw === tw || levenshtein(dw, tw) <= 2)) score++
    }
    if (score >= Math.min(targetWords.length, 2) && score > bestScore) {
      bestScore = score
      bestMatch = p
    }
  }
  return bestMatch || null
}

async function main() {
  console.log(APPLY ? '=== APPLYING AFC LEOPARDS vs MOMBASA EVENTS ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  // 1. Find Match by label
  const matches = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { label: { like: 'AFC Leopards' } },
        { label: { like: 'Mombasa' } }
      ]
    },
    sort: '-kickoff',
    depth: 2, 
    limit: 1
  })

  const match = matches.docs[0]
  if (!match) {
    console.error('❌ Match not found by label.')
    process.exit(1)
  }

  // 2. Verify Men's Football
  const homeTeam = match.homeTeam
  const awayTeam = match.awayTeam

  if (!homeTeam || !awayTeam) {
    console.error('❌ Match is missing Home or Away team.')
    process.exit(1)
  }

  if (homeTeam.gender !== 'men' || awayTeam.gender !== 'men') {
    console.error(`❌ Abort: Teams are not men's teams. (Home: ${homeTeam.gender}, Away: ${awayTeam.gender})`)
    process.exit(1)
  }

  if (homeTeam.sport?.slug !== 'football' && homeTeam.sport?.slug !== 'football-livescores') {
    console.error(`❌ Abort: Teams are not football. (Sport: ${homeTeam.sport?.slug})`)
    process.exit(1)
  }

  const isAfcHome = cleanName(homeTeam.name).includes('leopards')
  const afcTeamId = isAfcHome ? homeTeam.id : awayTeam.id
  const mombasaTeamId = isAfcHome ? awayTeam.id : homeTeam.id

  console.log(`Found Match: ${match.label} (${match.status})`)
  console.log(`AFC Leopards is ${isAfcHome ? 'HOME' : 'AWAY'}\n`)

  // 3. Fetch Squads
  const afcSquad = (await payload.find({ collection: 'squad-players', where: { team: { equals: afcTeamId } }, limit: 100 })).docs
  const mombasaSquad = (await payload.find({ collection: 'squad-players', where: { team: { equals: mombasaTeamId } }, limit: 100 })).docs

  const newEvents = []

  const processEvents = (events, teamId, squad, teamName) => {
    console.log(`--- Processing ${teamName} ---`)
    for (const ev of events) {
      if (ev.type === 'sub') {
        const onPlayer = findPlayer(ev.on, squad)
        const offPlayer = findPlayer(ev.off, squad)
        
        if (!onPlayer) { console.log(`   ❌ Skipping ${ev.minute}': ON "${ev.on}" not found.`); continue }
        if (!offPlayer) { console.log(`   ❌ Skipping ${ev.minute}': OFF "${ev.off}" not found.`); continue }
        
        console.log(`   🔄 ${ev.minute}': "${offPlayer.name}" -> "${onPlayer.name}"`)
        newEvents.push({ type: 'sub', teamRef: teamId, playerRef: onPlayer.id, offRef: offPlayer.id, minute: ev.minute })
      } else {
        const player = findPlayer(ev.player, squad)
        if (!player) { console.log(`   ❌ Skipping ${ev.minute}': "${ev.player}" not found.`); continue }
        
        if (ev.type === 'goal') {
          let assistId = null
          if (ev.assist) {
            const assistPlayer = findPlayer(ev.assist, squad)
            if (assistPlayer) assistId = assistPlayer.id
            else console.log(`   ⚠️ ${ev.minute}': Assist "${ev.assist}" not found. Goal saved without assist.`)
          }
          console.log(`   ⚽ ${ev.minute}': Goal by ${player.name}${assistId ? ' (assisted)' : ''}`)
          newEvents.push({ type: 'goal', teamRef: teamId, playerRef: player.id, assistRef: assistId, minute: ev.minute })
        } else if (ev.type === 'yellow') {
          console.log(`   🟨 ${ev.minute}': Yellow card for ${player.name}`)
          newEvents.push({ type: 'yellow', teamRef: teamId, playerRef: player.id, minute: ev.minute })
        }
      }
    }
    console.log('')
  }

  processEvents(AFC_EVENTS, afcTeamId, afcSquad, "AFC Leopards")
  processEvents(MOMBASA_EVENTS, mombasaTeamId, mombasaSquad, "Mombasa United")

  // 4. Save Events
  console.log(`--- Saving Events ---`)
  const currentEvents = match.events || []
  
  const eventsToAdd = newEvents.filter(ne => {
    return !currentEvents.some(ce => 
      ce.type === ne.type && 
      ce.minute === ne.minute && 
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
    console.log(`⏭️ No new events to add (already exist).`)
  }

  console.log(`\n=== SUMMARY ===`)
  console.log(`Run with --apply to write changes.`)
}

main().catch(e => { console.error(e); process.exit(1) })