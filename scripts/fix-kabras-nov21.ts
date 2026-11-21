import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })
const TARGET_DATE = '2026-11-21'

const KABRAS_STARTERS = [
  { name: 'Asuman Mugerwa', shirtNumber: 1 },
  { name: 'Eugene Sifuna', shirtNumber: 2 },
  { name: 'Ephrahim Oduor', shirtNumber: 3 },
  { name: 'Hillary Odhiambo', shirtNumber: 4 },
  { name: 'David Bunduki', shirtNumber: 5 },
  { name: 'Collins Indeche', shirtNumber: 6 },
  { name: 'Patrick Sabatia', shirtNumber: 7 },
  { name: 'Jeanson Misoga', shirtNumber: 8 },
  { name: 'Roy Maruti', shirtNumber: 9 },
  { name: 'Jackson Sketta', shirtNumber: 10 },
  { name: 'Rayvon Ambale', shirtNumber: 11 },
  { name: 'Walter Okoth', shirtNumber: 12 },
  { name: 'Derrick Ashiundu', shirtNumber: 13 },
  { name: 'Brian Mutua', shirtNumber: 14 },
  { name: 'Samuel Omollo', shirtNumber: 15 },
]

const KABRAS_SUBS = [
  { name: 'Teddy Akala', shirtNumber: 16 },
  { name: 'Emmanuel Otieno', shirtNumber: 17 },
  { name: 'Edward Mwaura', shirtNumber: 18 },
  { name: 'Kevin Wekesa', shirtNumber: 19 },
  { name: 'Alfred Orege', shirtNumber: 20 },
  { name: 'Michael Lukusi', shirtNumber: 21 },
  { name: 'Bryceson Adaka', shirtNumber: 22 },
  { name: 'Jone Kubu', shirtNumber: 23 },
]

const idOf = (v: any) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)
const clean = (s: unknown) =>
  String(s ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')

const isSecondTeam = (s: unknown) => /\b(ii|2|ess)\b/i.test(String(s ?? ''))

async function main() {
  console.log(APPLY ? '=== FIXING KABRAS RFC LINEUP ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  const res = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { kickoff: { greater_than_equal: `${TARGET_DATE}T00:00:00+03:00` } },
        { kickoff: { less_than_equal: `${TARGET_DATE}T23:59:59.999+03:00` } },
      ],
    },
    limit: 100,
    depth: 2,
    overrideAccess: true,
  })

  const dayMatches: any[] = res.docs ?? []

  // 1. Clean up mistaken Kabras RFC II lineup on Nov 21
  const essMatch = dayMatches.find((m) => {
    const h = clean(m.home)
    const a = clean(m.away)
    return h.includes('kabras') && a.includes('kcb') && (isSecondTeam(m.home) || isSecondTeam(m.away))
  })

  if (essMatch) {
    const essSide = clean(essMatch.home).includes('kabras') ? 'home' : 'away'
    const essLineups = await payload.find({
      collection: 'lineups',
      where: { and: [{ match: { equals: essMatch.id } }, { side: { equals: essSide } }] },
      limit: 5,
      depth: 0,
      overrideAccess: true,
    })

    for (const lu of essLineups.docs as any[]) {
      const playerIds = [
        idOf(lu.goalkeeper),
        ...(lu.starting ?? []).map((r: any) => idOf(r.player)),
        ...(lu.startingMore ?? []).map((r: any) => idOf(r.player)),
        ...(lu.substitutes ?? []).map((r: any) => idOf(r.player)),
      ].filter(Boolean)

      if (APPLY) {
        await payload.delete({ collection: 'lineups', id: lu.id, overrideAccess: true })
        console.log(`🗑️  Deleted mistaken ESS lineup ${lu.id} on "${essMatch.home} vs ${essMatch.away}"`)

        // Delete newly created players on Kabras II that were only in this lineup
        for (const pid of playerIds) {
          await payload.delete({ collection: 'squad-players', id: pid, overrideAccess: true }).catch(() => null)
        }
        console.log(`🗑️  Cleaned up ${playerIds.length} squad player record(s) from Kabras II`)
      } else {
        console.log(`[DRY] Would delete mistaken ESS lineup ${lu.id} on "${essMatch.home} vs ${essMatch.away}" and ${playerIds.length} squad player record(s)`)
      }
    }
  }

  // 2. Find exact 1st XV Kenya Cup match (exclude II / ESS)
  const firstMatch = dayMatches.find((m) => {
    const h = clean(m.home)
    const a = clean(m.away)
    const isKabrasKcb = (h.includes('kabras') && a.includes('kcb')) || (a.includes('kabras') && h.includes('kcb'))
    return isKabrasKcb && !isSecondTeam(m.home) && !isSecondTeam(m.away)
  })

  if (!firstMatch) {
    console.error(`❌ Could not find 1st XV Kabras RFC vs KCB RFC match on ${TARGET_DATE}`)
    process.exit(1)
  }

  const side: 'home' | 'away' = clean(firstMatch.home).includes('kabras') ? 'home' : 'away'
  let teamId = idOf(side === 'home' ? firstMatch.homeTeam : firstMatch.awayTeam)

  if (!teamId) {
    const tRes = await payload.find({
      collection: 'teams',
      where: { or: [{ name: { like: 'Kabras' } }, { displayName: { like: 'Kabras' } }] },
      limit: 10,
      depth: 0,
      overrideAccess: true,
    })
    const firstTeam = (tRes.docs as any[]).find((t) => !isSecondTeam(t.name) && !isSecondTeam(t.displayName))
    teamId = firstTeam?.id
  }

  if (!teamId) {
    console.error('❌ Could not resolve Kabras RFC (1st XV) team ID')
    process.exit(1)
  }

  console.log(`\nTarget Match: ${firstMatch.label ?? `${firstMatch.home} vs ${firstMatch.away}`} (ID: ${firstMatch.id})`)
  console.log(`Side: ${side.toUpperCase()} | Kabras RFC Team ID: ${teamId}`)

  const squadRes = await payload.find({
    collection: 'squad-players',
    where: { team: { equals: teamId } },
    limit: 300,
    depth: 0,
    overrideAccess: true,
  })
  const squad: any[] = [...squadRes.docs]
  const shirts = new Set<number>(squad.map((p) => p.shirtNumber).filter((n) => typeof n === 'number'))
  const usedIds = new Set<string>()

  const ensurePlayer = async (item: { name: string; shirtNumber: number }): Promise<string | null> => {
    const c = clean(item.name)
    const rev = c.split(' ').reverse().join(' ')
    const hit = squad.find(
      (p) => !usedIds.has(String(p.id)) && (clean(p.name) === c || clean(p.name) === rev),
    )

    if (hit) {
      usedIds.add(String(hit.id))
      console.log(`  [MATCH] ${item.name} -> ${hit.name} (${hit.id})`)
      return hit.id
    }

    const useShirt = !shirts.has(item.shirtNumber) ? item.shirtNumber : undefined
    if (typeof useShirt === 'number') shirts.add(useShirt)

    if (!APPLY) {
      console.log(`  [DRY CREATE] ${item.name} (#${useShirt ?? 'omit'})`)
      return null
    }

    const made: any = await payload.create({
      collection: 'squad-players',
      data: {
        name: item.name,
        team: teamId,
        ...(typeof useShirt === 'number' ? { shirtNumber: useShirt } : {}),
      } as any,
      overrideAccess: true,
    })
    squad.push(made)
    usedIds.add(String(made.id))
    console.log(`  [CREATED] ${made.name} (${made.id}, #${useShirt ?? 'omit'})`)
    return made.id
  }

  const sIds: string[] = []
  for (const p of KABRAS_STARTERS) {
    const id = await ensurePlayer(p)
    if (id) sIds.push(id)
  }

  const bIds: string[] = []
  for (const p of KABRAS_SUBS) {
    const id = await ensurePlayer(p)
    if (id) bIds.push(id)
  }

  const data: any = {
    match: firstMatch.id,
    side,
    format: 'rugby-15',
    starting: sIds.slice(0, 10).map((player) => ({ player })),
    startingMore: sIds.slice(10, 15).map((player) => ({ player })),
    substitutes: bIds.map((player) => ({ player })),
    complete: true,
  }

  const ex = await payload.find({
    collection: 'lineups',
    where: { and: [{ match: { equals: firstMatch.id } }, { side: { equals: side } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  if (APPLY) {
    if (ex.docs[0]) {
      await payload.update({
        collection: 'lineups',
        id: ex.docs[0].id,
        data,
        overrideAccess: true,
        context: { skipLineupCopy: true },
      })
      console.log(`✅ Updated Kabras RFC lineup ${ex.docs[0].id}`)
    } else {
      const created = await payload.create({
        collection: 'lineups',
        data,
        overrideAccess: true,
        context: { skipLineupCopy: true },
      })
      console.log(`✅ Created Kabras RFC lineup ${created.id}`)
    }
  } else {
    console.log(`[DRY] Would ${ex.docs[0] ? 'update' : 'create'} Kabras RFC (1st XV) lineup (15 starters, 8 subs)`)
    console.log('\nNext: npx tsx scripts/fix-kabras-nov21.ts --apply')
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
