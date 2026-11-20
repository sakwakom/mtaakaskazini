import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const TARGET_DATE = '2026-11-19'
const TEAM_NAME = 'Denmak FC'

const GK = { name: 'Rashid Aziz', shirtNumber: 1 }

const STARTERS = [
  { name: 'Ogara', shirtNumber: 4 },
  { name: 'Rashid Yawa', shirtNumber: 2 },
  { name: 'Lopez Jr', shirtNumber: 5 },
  { name: 'Bwengo', shirtNumber: 6 },
  { name: 'Simiti', shirtNumber: 8 },
  { name: 'James Ngowa', shirtNumber: 17 },
  { name: 'Bahatisha', shirtNumber: 11 },
  { name: 'Mzara', shirtNumber: 9 },
  { name: 'Kizianda', shirtNumber: 10 },
  { name: 'Boka', shirtNumber: 7 },
]

const SUBS = [
  { name: 'Omar', shirtNumber: null },
  { name: 'Muslim', shirtNumber: null },
  { name: 'Kalato', shirtNumber: null },
  { name: 'Kante', shirtNumber: null },
  { name: 'Bwangao', shirtNumber: null },
  { name: 'Mekki', shirtNumber: null },
  { name: 'Bokoko', shirtNumber: null },
]

const idOf = (v: any) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)
const cleanName = (s: unknown) =>
  String(s ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, '')

async function main() {
  console.log(APPLY ? '=== APPLYING DENMAK FC LINEUP ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  // 1. Find finished match on target date
  const startOfDay = `${TARGET_DATE}T00:00:00+03:00`
  const endOfDay = `${TARGET_DATE}T23:59:59.999+03:00`

  const matches = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { kickoff: { greater_than_equal: startOfDay } },
        { kickoff: { less_than_equal: endOfDay } },
        { status: { equals: 'finished' } },
        {
          or: [
            { home: { like: TEAM_NAME } },
            { away: { like: TEAM_NAME } },
          ],
        },
      ],
    },
    depth: 1,
    limit: 5,
    overrideAccess: true,
  })

  const match: any = matches.docs[0]
  if (!match) {
    console.error(`❌ Could not find finished match for ${TEAM_NAME} on ${TARGET_DATE}`)
    process.exit(1)
  }

  const isHome = cleanName(match.home).includes(cleanName(TEAM_NAME))
  const side = isHome ? 'home' : 'away'
  let teamId = idOf(isHome ? match.homeTeam : match.awayTeam)

  // Fallback team lookup by name if homeTeam/awayTeam relationship wasn't populated
  if (!teamId) {
    const teamRes = await payload.find({
      collection: 'teams',
      where: { or: [{ name: { like: 'Denmak' } }, { displayName: { like: 'Denmak' } }] },
      limit: 5,
      depth: 0,
      overrideAccess: true,
    })
    teamId = teamRes.docs[0]?.id
  }

  if (!teamId) {
    console.error(`❌ Could not resolve team ID for ${TEAM_NAME}`)
    process.exit(1)
  }

  console.log(`Match: ${match.label || `${match.home} vs ${match.away}`} (ID: ${match.id}, status: ${match.status})`)
  console.log(`Side:  ${side.toUpperCase()} (Team ID: ${teamId})\n`)

  // 2. Load current squad
  const squadRes = await payload.find({
    collection: 'squad-players',
    where: { team: { equals: teamId } },
    limit: 200,
    depth: 0,
    overrideAccess: true,
  })
  const squad: any[] = [...squadRes.docs]
  const usedShirts = new Set<number>(
    squad.map((p) => p.shirtNumber).filter((n) => typeof n === 'number'),
  )

  const findInSquad = (name: string) => {
    const c = cleanName(name)
    let hit = squad.find((x) => cleanName(x.name) === c)
    if (hit) return hit

    const parts = c.split(' ').filter(Boolean)
    const last = parts[parts.length - 1]
    if (last && last.length > 2) {
      hit = squad.find((x) => cleanName(x.name).split(' ').includes(last))
      if (hit) return hit
    }
    return null
  }

  // 3. Match existing players or create missing ones
  const resolvePlayer = async (
    entry: { name: string; shirtNumber: number | null },
    isGk = false,
  ) => {
    const existing = findInSquad(entry.name)
    if (existing) {
      if (isGk && existing.position && existing.position !== 'GK') {
        console.warn(`⚠️  ${existing.name} has position=${existing.position}; updating to GK so Lineups validation passes.`)
        if (APPLY) {
          await payload.update({
            collection: 'squad-players',
            id: existing.id,
            data: { position: 'GK' },
            overrideAccess: true,
          })
        }
      }
      console.log(`   [MATCH] ${entry.name} -> ${existing.name} (ID: ${existing.id})`)
      return existing.id
    }

    const canUseShirt =
      entry.shirtNumber !== null && !usedShirts.has(entry.shirtNumber)
    const shirtToSet = canUseShirt ? entry.shirtNumber : undefined
    if (shirtToSet) usedShirts.add(shirtToSet)

    const shirtNote =
      entry.shirtNumber === null
        ? 'no shirt'
        : canUseShirt
          ? `#${entry.shirtNumber}`
          : `#${entry.shirtNumber} already taken in squad, omitting shirt`

    if (!APPLY) {
      console.log(`   [DRY CREATE] ${entry.name} (${isGk ? 'GK, ' : ''}${shirtNote})`)
      return `dry_${cleanName(entry.name)}`
    }

    const created: any = await payload.create({
      collection: 'squad-players',
      data: {
        name: entry.name,
        team: teamId,
        ...(isGk ? { position: 'GK' } : {}),
        ...(shirtToSet ? { shirtNumber: shirtToSet } : {}),
      } as any,
      overrideAccess: true,
    })
    squad.push(created)
    console.log(`   [CREATED] ${created.name} (ID: ${created.id}, ${isGk ? 'GK, ' : ''}${shirtNote})`)
    return created.id
  }

  console.log('Resolving squad players:')
  const gkId = await resolvePlayer(GK, true)
  const starterIds: any[] = []
  for (const s of STARTERS) starterIds.push(await resolvePlayer(s, false))
  const subIds: any[] = []
  for (const b of SUBS) subIds.push(await resolvePlayer(b, false))

  // 4. Upsert Lineup
  const lineupData: any = {
    match: match.id,
    side,
    goalkeeper: gkId,
    starting: starterIds.map((id) => ({ player: id })),
    substitutes: subIds.map((id) => ({ player: id })),
    complete: true,
  }

  const existingLineup = await payload.find({
    collection: 'lineups',
    where: { and: [{ match: { equals: match.id } }, { side: { equals: side } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  console.log('')
  if (APPLY) {
    if (existingLineup.docs.length > 0) {
      await payload.update({
        collection: 'lineups',
        id: existingLineup.docs[0].id,
        data: lineupData,
        overrideAccess: true,
        context: { skipLineupCopy: true },
      })
      console.log(`✅ Updated existing lineup (ID: ${existingLineup.docs[0].id})`)
    } else {
      const created = await payload.create({
        collection: 'lineups',
        data: lineupData,
        overrideAccess: true,
        context: { skipLineupCopy: true },
      })
      console.log(`✅ Created new lineup (ID: ${created.id})`)
    }
  } else {
    console.log(`[DRY] Would ${existingLineup.docs.length > 0 ? 'update' : 'create'} lineup for ${TEAM_NAME} (${side}).`)
    console.log(`      GK: 1 | Starters: ${starterIds.length} (11 total) | Subs: ${subIds.length} | complete: true`)
    console.log('\nRun with --apply to write changes:\n  npx tsx scripts/set-denmak-lineup.ts --apply')
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
