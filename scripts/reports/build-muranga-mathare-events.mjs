import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

// --- DATA FROM TABLE ---
const MURANGA_EVENTS = [
  { minute: 55, type: 'goal', player: 'Michael Owen' },
  { minute: 57, type: 'sub', off: 'Lucas Maina', on: 'Thadeas Pkemoi' },
  { minute: 57, type: 'sub', off: 'Majaliwa Jefwa Charo', on: 'Mark Mwaniki' },
  { minute: 77, type: 'sub', off: 'Telvin Maina', on: 'Ally Yusuf' },
  { minute: 85, type: 'sub', off: 'Elvin Barasa', on: 'Michael Macharia' }
]

const MATHARE_EVENTS = [
  { minute: 16, type: 'goal', player: 'Victor Ochami Omune', assist: 'Michael Oduor' },
  { minute: 45, type: 'sub', off: 'Evans Maliachi', on: 'Michael Mutinda' },
  { minute: 51, type: 'yellow', player: 'Joshua Nyatini' },
  { minute: 54, type: 'yellow', player: 'John Makwata Mark' },
  { minute: 64, type: 'sub', off: 'John Makwata Mark', on: 'David Simiyu' },
  { minute: 64, type: 'sub', off: 'John Junior Nyawir', on: 'Hillary Kiprotich' },
  { minute: 64, type: 'sub', off: 'Elli Asieche', on: 'Musa Masika' },
  { minute: 66, type: 'sub', off: 'Michael Oduor', on: 'Isaac Omweri' },
  { minute: 86, type: 'goal', player: 'Victor Ochami Omune', assist: 'Isaac Omweri' },
  { minute: 91, type: 'yellow', player: 'Isaac Omweri' }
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
  console.log(APPLY ? '=== APPLYING MURANGA vs MATHARE EVENTS ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  // 1. Find Match (Search by label to ensure we get the right teams)
  const matches = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { label: { like: 'Murang' } },
        { label: { like: 'Mathare' } }
      ]
    },
    sort: '-kickoff',
    depth: 2, // Fetch teams to verify gender and sport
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

  const isMurangaHome = cleanName(homeTeam.name).includes('murang')
  const murangaTeamId = isMurangaHome ? homeTeam.id : awayTeam.id
  const mathareTeamId = isMurangaHome ? awayTeam.id : homeTeam.id

  console.log(`Found Match: ${match.label} (${match.status})`)
  console.log(`Murang'a Seal is ${isMurangaHome ? 'HOME' : 'AWAY'}\n`)

  // 3. Fetch Squads
  const murangaSquad = (await payload.find({ collection: 'squad-players', where: { team: { equals: murangaTeamId } }, limit: 100 })).docs
  const mathareSquad = (await payload.find({ collection: 'squad-players', where: { team: { equals: mathareTeamId } }, limit: 100 })).docs

  const newEvents = []

  // Helper to process events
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

  processEvents(MURANGA_EVENTS, murangaTeamId, murangaSquad, "Murang'a Seal")
  processEvents(MATHARE_EVENTS, mathareTeamId, mathareSquad, "Mathare United")

  // 4. Save Events
  console.log(`--- Saving Events ---`)
  const currentEvents = match.events || []
  
  // Idempotency check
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