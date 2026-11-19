import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const STARTING_XI = [
  { shirt: 1, name: 'Francis Katana' },   // GK
  { shirt: 2, name: 'Leonard Okuku' },
  { shirt: 3, name: 'Shaban Ramadhan' },
  { shirt: 4, name: 'Mwalimu Doka' },
  { shirt: 5, name: 'Charles Ochieng' },
  { shirt: 6, name: 'Don Otieno' },
  { shirt: 7, name: 'Chaka Mohammed' },
  { shirt: 8, name: 'Othman Mbaji' },
  { shirt: 9, name: 'Joash Ndale' },
  { shirt: 10, name: 'Yusuf Ali' },
  { shirt: 11, name: 'Suleiman Kahema' }
]

const SUBS = [
  { name: 'Gonda' },
  { name: 'Oroni' },
  { name: 'Mwaperu' },
  { name: 'Biko' },
  { name: 'Alex' },
  { name: 'Shaw' },
  { name: 'Muga' },
  { name: 'Hafidh' }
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

function findPlayerByName(name, dbPlayers) {
  const target = cleanName(name)
  let match = dbPlayers.find(p => cleanName(p.name) === target)
  if (match) return match
  
  match = dbPlayers.find(p => cleanName(p.name).includes(target))
  if (match) return match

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
  console.log(APPLY ? '=== BUILDING BANDARI YOUTH LINEUP ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  const teams = await payload.find({ 
    collection: 'teams', 
    where: { name: { like: 'Bandari Youth' } }, 
    limit: 5, 
    depth: 0 
  })
  const team = teams.docs[0]
  
  if (!team) {
    console.error('❌ Could not find Bandari Youth FC.')
    process.exit(1)
  }
  console.log(`Found Team: ${team.name} (ID: ${team.id})`)

  const matches = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { label: { like: 'Bandari Youth' } },
        { label: { like: 'Butterfly' } }
      ]
    },
    sort: '-kickoff',
    depth: 1,
    limit: 1
  })

  const match = matches.docs[0]
  if (!match) {
    console.error('❌ Match not found (Bandari Youth vs Butterfly).')
    process.exit(1)
  }

  const isHome = String(match.homeTeam) === String(team.id) || (typeof match.homeTeam === 'object' && match.homeTeam.id === team.id)
  const side = isHome ? 'home' : 'away'
  
  console.log(`Found Match: ${match.label} (${match.status})`)
  console.log(`Bandari Youth is ${side.toUpperCase()}\n`)

  const dbPlayers = (await payload.find({ collection: 'squad-players', where: { team: { equals: team.id } }, limit: 200 })).docs
  const squadIds = []

  const processPlayer = async (p, index, isSub) => {
    let finalPlayer = null

    if (isSub) {
      finalPlayer = findPlayerByName(p.name, dbPlayers)
      if (finalPlayer) console.log(`   ✅ Name match: "${p.name}" -> DB "${finalPlayer.name}"`)
    } else {
      finalPlayer = dbPlayers.find(x => x.shirtNumber === p.shirt)
      if (finalPlayer) console.log(`   ✅ #${p.shirt} -> DB "${finalPlayer.name}"`)
    }

    // CRITICAL FIX: Prevent using a player who is already in the lineup (e.g. a sub matching a starter's name)
    if (finalPlayer && squadIds.includes(finalPlayer.id)) {
      console.log(`   ⚠️ Match rejected: "${p.name}" matched a player already in the lineup. Creating new.`)
      finalPlayer = null
    }

    if (finalPlayer) {
      squadIds.push(finalPlayer.id)
    } else {
      console.log(`   ➕ Creating: "${p.name}" ${!isSub ? `(#${p.shirt})` : ''}`)
      if (APPLY) {
        try {
          finalPlayer = await payload.create({
            collection: 'squad-players',
            data: { 
              name: p.name, 
              team: team.id, 
              position: index === 0 && !isSub ? 'GK' : null, 
              nationality: 'Kenyan', 
              gender: 'male',
              ...(!isSub ? { shirtNumber: p.shirt } : {})
            },
            overrideAccess: true
          })
          dbPlayers.push(finalPlayer)
          squadIds.push(finalPlayer.id)
        } catch (e) {
          console.log(`      ⚠️ Failed to create: ${e.message}`)
        }
      } else {
        squadIds.push(-1)
      }
    }
  }

  console.log(`--- Processing Starting XI ---`)
  for (let i = 0; i < STARTING_XI.length; i++) {
    await processPlayer(STARTING_XI[i], i, false)
  }

  console.log(`\n--- Processing Subs ---`)
  for (let i = 0; i < SUBS.length; i++) {
    await processPlayer(SUBS[i], i + STARTING_XI.length, true)
  }

  console.log(`\n--- Building Lineup ---`)
  const existingLineup = await payload.find({
    collection: 'lineups',
    where: { and: [{ match: { equals: match.id } }, { side: { equals: side } }] },
    limit: 1
  })

  const gkId = squadIds[0]
  const starterIds = squadIds.slice(1, 11)
  const subIds = squadIds.slice(11)

  if (starterIds.includes(-1)) {
    console.log(`   ⚠️ Lineup incomplete (some players failed to create). Skipping save.`)
    process.exit(0)
  }

  const lineupData = {
    match: match.id,
    side: side,
    goalkeeper: gkId,
    starting: starterIds.map(id => ({ player: id })),
    substitutes: subIds.filter(id => id !== -1).map(id => ({ player: id })),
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
      console.log(`   ✅ Updated existing lineup (ID: ${existingLineup.docs[0].id})`)
    } else {
      const newL = await payload.create({
        collection: 'lineups',
        data: lineupData,
        overrideAccess: true,
        context: { skipLineupCopy: true }
      })
      console.log(`   ✅ Created new lineup (ID: ${newL.id})`)
    }
  } else {
    console.log(`   [DRY] Would ${existingLineup.docs.length > 0 ? 'update' : 'create'} lineup.`)
  }

  console.log(`\n=== SUMMARY ===`)
  console.log(`Run with --apply to write changes.`)
}

main().catch(e => { console.error(e); process.exit(1) })