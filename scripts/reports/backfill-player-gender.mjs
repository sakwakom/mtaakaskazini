import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

// 1. Fetch all squad-players with team populated
const all = await payload.find({
  collection: 'squad-players',
  limit: 20000,
  pagination: false,
  depth: 1,
})
const total = all.docs.length

// 2. Filter to those with no gender set (null, undefined, or empty string)
const missing = all.docs.filter((p) => {
  const g = p.gender
  return g === null || g === undefined || g === ''
})

console.log(`=== PLAYERS WITHOUT GENDER ===`)
console.log(`Total squad-players:      ${total}`)
console.log(`Without gender:           ${missing.length}`)

if (missing.length === 0) {
  console.log(`\n✅ Nothing to fix — all players already have a gender.`)
  process.exit(0)
}

// 3. Group by team to see resolvability
const byTeam = new Map()
for (const p of missing) {
  const teamId = typeof p.team === 'object' ? p.team?.id : p.team
  const teamName = typeof p.team === 'object' ? (p.team?.name ?? `team ${teamId}`) : `team ${teamId}`
  const teamGender = typeof p.team === 'object' ? (p.team?.gender ?? null) : null
  const key = `${teamId}`
  if (!byTeam.has(key)) {
    byTeam.set(key, { teamId, teamName, teamGender, players: [] })
  }
  byTeam.get(key).players.push(p)
}

// 4. Partition: resolvable (team has gender) vs unresolvable
const resolvable = []
const unresolvable = []
for (const group of byTeam.values()) {
  const willResolve = group.teamGender === 'men' || group.teamGender === 'women'
  if (willResolve) {
    resolvable.push(group)
  } else {
    unresolvable.push(group)
  }
}

console.log(`\nTeams to fix:               ${resolvable.length} team(s), ${resolvable.reduce((n, g) => n + g.players.length, 0)} player(s)`)
console.log(`Teams blocked (no gender):  ${unresolvable.length} team(s), ${unresolvable.reduce((n, g) => n + g.players.length, 0)} player(s)`)

if (resolvable.length > 0) {
  console.log(`\n--- RESOLVABLE (will get gender from team) ---`)
  for (const g of resolvable) {
    const arrow = g.teamGender === 'men' ? '→ male' : '→ female'
    console.log(`\n✅ ${g.teamName} (${g.teamGender} ${arrow}) — ${g.players.length} player(s):`)
    for (const p of g.players) {
      const name = p.name ?? p.displayLabel ?? `id ${p.id}`
      console.log(`     • ${name}`)
    }
  }
}

if (unresolvable.length > 0) {
  console.log(`\n--- BLOCKED (team has no gender set — fix team first) ---`)
  for (const g of unresolvable) {
    console.log(`\n⚠️  ${g.teamName} — team.gender is "${g.teamGender ?? 'unset'}"`)
    console.log(`   ${g.players.length} player(s) waiting:`)
    for (const p of g.players) {
      const name = p.name ?? p.displayLabel ?? `id ${p.id}`
      console.log(`     • ${name}`)
    }
  }
}

// 5. Apply
if (!APPLY) {
  console.log(`\n=== DRY RUN — run with --apply to update ${resolvable.reduce((n, g) => n + g.players.length, 0)} player(s) ===`)
  process.exit(0)
}

console.log(`\n=== APPLYING ===`)
let ok = 0
let failed = 0
for (const g of resolvable) {
  console.log(`\n${g.teamName}:`)
  for (const p of g.players) {
    const name = p.name ?? p.displayLabel ?? `id ${p.id}`
    try {
      // Empty data → beforeChange hook reads originalDoc.team and sets data.gender
      await payload.update({
        collection: 'squad-players',
        id: p.id,
        data: {},
        overrideAccess: true,
      })
      ok++
      console.log(`   ✅ ${name}`)
    } catch (e) {
      failed++
      console.log(`   ❌ ${name} — ${e.message}`)
    }
  }
}

console.log(`\n=== SUMMARY ===`)
console.log(`Updated:  ${ok}`)
console.log(`Failed:   ${failed}`)
console.log(`Blocked:  ${unresolvable.reduce((n, g) => n + g.players.length, 0)} (team.gender missing)`)