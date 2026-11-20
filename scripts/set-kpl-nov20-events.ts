import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })
const TARGET_DATE = '2026-11-20'

type RawEvent =
  | { minute: number; side: 'home' | 'away'; kind: 'sub'; on: string; off: string }
  | { minute: number; side: 'home' | 'away'; kind: 'goal'; scorer: string; assist?: string }
  | { minute: number; side: 'home' | 'away'; kind: 'card'; player: string; card?: 'yellow' | 'red' }

type FixtureEventsJob = {
  homeCandidates: string[]
  awayCandidates: string[]
  events: RawEvent[]
}

const JOBS: FixtureEventsJob[] = [
  {
    homeCandidates: ['Mathare United FC', 'Mathare United', 'Mathare'],
    awayCandidates: ['Kakamega Homeboyz', 'Homeboyz'],
    events: [
      { minute: 45, side: 'home', kind: 'sub', on: 'Michael Oduor', off: 'Musa Masika' },
      { minute: 45, side: 'home', kind: 'sub', on: 'Evans Maliachi', off: 'Michael Mutinda' },
      { minute: 45, side: 'away', kind: 'sub', on: 'Bonface Omondi', off: 'Thomas Omolle' },
      { minute: 48, side: 'home', kind: 'card', player: 'Ambrose Sifuna', card: 'yellow' },
      { minute: 50, side: 'home', kind: 'card', player: 'John Junior Nyawir', card: 'yellow' },
      { minute: 57, side: 'away', kind: 'goal', scorer: 'Timothy Lumasai Ndayala', assist: 'Thomas Omolle' },
      { minute: 60, side: 'home', kind: 'goal', scorer: 'Musa Masika' },
      { minute: 60, side: 'home', kind: 'sub', on: 'John Makwata Mark', off: 'David Simiyu' },
      { minute: 61, side: 'home', kind: 'sub', on: 'Joshua Nyatini', off: 'Mohammed Kilume' },
      { minute: 61, side: 'home', kind: 'sub', on: 'Elli Asieche', off: 'Isaac Omweri' },
      { minute: 70, side: 'away', kind: 'sub', on: 'Glen Masava Otunga', off: 'Rodgers Ouma' },
      { minute: 93, side: 'away', kind: 'card', player: 'Lennox Kariuki Kimani', card: 'yellow' },
    ],
  },
  {
    homeCandidates: ['Bandari FC', 'Bandari'],
    awayCandidates: ["Murang'a Seal", 'Muranga Seal', 'Seal'],
    events: [
      { minute: 4, side: 'away', kind: 'goal', scorer: '', assist: 'Lucas Maina' },
      { minute: 5, side: 'away', kind: 'goal', scorer: 'Josephat Lopaga' },
      { minute: 9, side: 'home', kind: 'card', player: 'David Owino Ambulu', card: 'yellow' },
      { minute: 45, side: 'home', kind: 'sub', on: 'Abdallah Hassan', off: 'Beja Nyamawi' },
      { minute: 45, side: 'away', kind: 'card', player: 'Telvin Maina', card: 'yellow' },
      { minute: 46, side: 'away', kind: 'sub', on: 'Telvin Maina', off: 'Ally Yusuf' },
      { minute: 46, side: 'away', kind: 'sub', on: 'Majaliwa Jefwa Charo', off: 'Michael Macharia' },
      { minute: 61, side: 'away', kind: 'sub', on: 'Lucas Maina', off: 'Shami Mwinyi' },
      { minute: 65, side: 'home', kind: 'sub', on: 'Juma Izzadini', off: 'Amza Ngamchiya' },
      { minute: 66, side: 'home', kind: 'sub', on: 'Alex Kipruto', off: 'William Wadri' },
      { minute: 66, side: 'home', kind: 'sub', on: 'Swaleh Pamba', off: 'Rajab Omar' },
      { minute: 78, side: 'away', kind: 'sub', on: 'Elvin Barasa', off: 'Thadeas Pkemoi' },
      { minute: 83, side: 'away', kind: 'goal', scorer: 'Shami Mwinyi' },
      { minute: 87, side: 'away', kind: 'sub', on: 'Michael Owen', off: 'Paul Njuguna Ngugi' },
    ],
  },
]

const idOf = (v: any) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)
const cleanName = (s: unknown) =>
  String(s ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')

function findPlayer(squad: any[], name: string) {
  const c = cleanName(name)
  if (!c) return null
  const exact = squad.find((p) => cleanName(p.name) === c)
  if (exact) return exact

  const tokens = c.split(' ').filter((t) => t.length > 2)
  if (tokens.length >= 2) {
    const multiHit = squad.find((p) => {
      const pTokens = cleanName(p.name).split(' ')
      return tokens.every((t) => pTokens.includes(t))
    })
    if (multiHit) return multiHit
  }

  const last = tokens[tokens.length - 1]
  if (last) {
    const lastHit = squad.find((p) => cleanName(p.name).split(' ').includes(last))
    if (lastHit) return lastHit
  }
  return null
}

async function main() {
  console.log(APPLY ? '=== APPLYING KPL NOV 20 EVENTS ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  const startOfDay = `${TARGET_DATE}T00:00:00+03:00`
  const endOfDay = `${TARGET_DATE}T23:59:59.999+03:00`

  const dayMatchesRes = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { kickoff: { greater_than_equal: startOfDay } },
        { kickoff: { less_than_equal: endOfDay } },
      ],
    },
    limit: 100,
    depth: 2,
    overrideAccess: true,
  })

  const matchesList: any[] = dayMatchesRes.docs ?? []
  let updatedCount = 0

  for (const job of JOBS) {
    const match = matchesList.find((m) => {
      const h = cleanName(m.home)
      const a = cleanName(m.away)
      const hMatch = job.homeCandidates.some((c) => h.includes(cleanName(c)) || cleanName(c).includes(h))
      const aMatch = job.awayCandidates.some((c) => a.includes(cleanName(c)) || cleanName(c).includes(a))
      return hMatch && aMatch
    })

    if (!match) {
      console.error(`❌ Could not find match on ${TARGET_DATE} for ${job.homeCandidates[0]} vs ${job.awayCandidates[0]}`)
      continue
    }

    console.log(`\n--- Match: ${match.label || `${match.home} vs ${match.away}`} (ID: ${match.id}) ---`)

    const homeTeamId = idOf(match.homeTeam)
    const awayTeamId = idOf(match.awayTeam)
    if (!homeTeamId || !awayTeamId) {
      console.error(`⚠️ Missing homeTeam or awayTeam ID on match ${match.id}; skipping.`)
      continue
    }

    const homeSquad: any[] = (
      await payload.find({
        collection: 'squad-players',
        where: { team: { equals: homeTeamId } },
        limit: 200,
        depth: 0,
        overrideAccess: true,
      })
    ).docs

    const awaySquad: any[] = (
      await payload.find({
        collection: 'squad-players',
        where: { team: { equals: awayTeamId } },
        limit: 200,
        depth: 0,
        overrideAccess: true,
      })
    ).docs

    const defaultGender =
      match.homeTeam?.gender === 'women' || match.awayTeam?.gender === 'women' ? 'female' : 'male'

    const ensureSquadPlayer = async (name: string, side: 'home' | 'away') => {
      const teamId = side === 'home' ? homeTeamId : awayTeamId
      const squad = side === 'home' ? homeSquad : awaySquad
      const hit = findPlayer(squad, name)
      if (hit) return hit

      if (!APPLY) {
        console.log(`   [DRY CREATE PLAYER] "${name}" (${side} team ${teamId})`)
        return { id: `dry_${cleanName(name).replace(/ /g, '_')}`, name }
      }

      const created: any = await payload.create({
        collection: 'squad-players',
        data: { name, team: teamId, gender: defaultGender } as any,
        overrideAccess: true,
      })
      squad.push(created)
      console.log(`   [CREATED PLAYER] "${created.name}" (ID: ${created.id})`)
      return created
    }

    const stagedEvents: any[] = []

    for (const ev of job.events) {
      const teamRef = ev.side === 'home' ? homeTeamId : awayTeamId

      if (ev.kind === 'sub') {
        const onP = await ensureSquadPlayer(ev.on, ev.side)
        const offP = await ensureSquadPlayer(ev.off, ev.side)
        console.log(`   ${ev.minute}' [${ev.side.toUpperCase()}] SUB: ON ${onP.name} (${onP.id}) for OFF ${offP.name} (${offP.id})`)
        stagedEvents.push({
          type: 'sub',
          teamRef,
          playerRef: onP.id,
          offRef: offP.id,
          minute: ev.minute,
        })
      } else if (ev.kind === 'goal') {
        const scorerP = ev.scorer ? await ensureSquadPlayer(ev.scorer, ev.side) : null
        const assistP = ev.assist ? await ensureSquadPlayer(ev.assist, ev.side) : null

        if (scorerP) {
          console.log(`   ${ev.minute}' [${ev.side.toUpperCase()}] GOAL: ${scorerP.name} (${scorerP.id})`)
          stagedEvents.push({
            type: 'goal',
            teamRef,
            playerRef: scorerP.id,
            minute: ev.minute,
          })
        }
        if (assistP) {
          console.log(`   ${ev.minute}' [${ev.side.toUpperCase()}] ASSIST: ${assistP.name} (${assistP.id})`)
          stagedEvents.push({
            type: 'assist',
            teamRef,
            playerRef: assistP.id,
            minute: ev.minute,
          })
        }
      } else if (ev.kind === 'card') {
        const cardP = await ensureSquadPlayer(ev.player, ev.side)
        const cardKind = ev.card ?? 'yellow'
        console.log(`   ${ev.minute}' [${ev.side.toUpperCase()}] CARD (${cardKind}): ${cardP.name} (${cardP.id})`)
        stagedEvents.push({
          type: cardKind === 'red' ? 'red' : 'yellow',
          teamRef,
          playerRef: cardP.id,
          minute: ev.minute,
        })
      }
    }

    if (APPLY) {
      const existingEvents: any[] = Array.isArray(match.events) ? match.events : []
      const toAppend = stagedEvents.filter((ne) => {
        const nePlayer = String(idOf(ne.playerRef))
        const neOff = ne.offRef ? String(idOf(ne.offRef)) : ''
        return !existingEvents.some(
          (ce) =>
            ce.type === ne.type &&
            Number(ce.minute) === Number(ne.minute) &&
            String(idOf(ce.playerRef)) === nePlayer &&
            String(idOf(ce.offRef) ?? '') === neOff,
        )
      })

      if (toAppend.length > 0) {
        await payload.update({
          collection: 'matches',
          id: match.id,
          data: { events: [...existingEvents, ...toAppend] } as any,
          overrideAccess: true,
        })
        console.log(`   ✅ Appended ${toAppend.length} new event(s) to match ${match.id}.`)
        updatedCount++
      } else {
        console.log(`   ⏭️ All ${stagedEvents.length} event(s) already present on match ${match.id}.`)
      }
    } else {
      console.log(`   [DRY] Staged ${stagedEvents.length} event(s) for match ${match.id}.`)
    }
  }

  console.log('\n=== SUMMARY ===')
  if (APPLY) {
    console.log(`Updated ${updatedCount} match(es).`)
  } else {
    console.log('Dry run complete. Review above, then run:\n  npx tsx scripts/set-kpl-nov20-events.ts --apply')
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
