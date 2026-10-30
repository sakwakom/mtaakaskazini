/**
 * cron/backfill-teams/route.ts
 * One-off backfill for matches entered before the team and stadium pickers existed. Protected by
 * CRON_SECRET. A DRY RUN by default (reports only). Add ?apply=1 to write, and ?limit=N (default
 * 150, max 500) to process N matches per call; run it again until "remaining" is 0.
 *
 * For each match it only FILLS EMPTY links: homeTeam / awayTeam from the home / away text (the
 * team is found by name, ignoring case and extra spaces; a missing team is created with the
 * competition's gender, men or women, and the competition's sport), and stadium from the old
 * free-text venue when it matches a stadium name exactly. Nothing already set is changed. An
 * existing team of ANOTHER sport than the competition is never linked: it is listed so the
 * fixture or the team can be corrected. Scores, events and gate data are never touched. A mixed
 * competition never creates teams (they are listed instead), because a team must be men's or
 * women's. Matches whose venue matches no stadium are listed by venue so the stadiums can be
 * added, then run again. The updates tell the stadium, round and clash rules to stand aside,
 * because old matches may break them.
 *
 * It also returns two read-only reports so old data can be fixed by hand: dataChecks lists league,
 * cup and tournament matches with no round (now required when saving in the admin), every existing
 * case of two matches at the same stadium and kickoff time (now refused), teams with no sport, and
 * matches whose teams are of another sport than the competition. The figures are worked out before
 * this call's writes, so run the dry run again after applying. Also returns a read-only audit of
 * genders. Delete this file afterwards.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from '@/lib/articles'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const clean = (s: unknown) =>
  String(s ?? '')
    .trim()
    .replace(/\s+/g, ' ')
const key = (s: unknown) => clean(s).toLowerCase()
const sideGender = (g: unknown) => (g === 'women' ? 'women' : g === 'men' ? 'men' : null)

type Plan = { id: number; comp: any; home?: string; away?: string; stadiumId?: number }

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`)
    return new Response('Unauthorized', { status: 401 })

  const url = new URL(req.url)
  const apply = url.searchParams.get('apply') === '1'
  const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 150, 1), 500)
  const payload = await getPayloadClient()
  const all = { limit: 20000, pagination: false as const, depth: 0, overrideAccess: true }

  const [comps, teams, stadiums, sports, matches, everyMatch, totalMatches] = await Promise.all([
    payload.find({ collection: 'competitions', ...all }),
    payload.find({ collection: 'teams', ...all }),
    payload.find({ collection: 'stadiums', ...all }),
    payload.find({ collection: 'sports', ...all }),
    payload.find({
      collection: 'matches',
      where: {
        or: [
          { homeTeam: { exists: false } },
          { awayTeam: { exists: false } },
          { stadium: { exists: false } },
        ],
      },
      select: {
        home: true,
        away: true,
        homeTeam: true,
        awayTeam: true,
        stadium: true,
        venue: true,
        competition: true,
      },
      ...all,
    }),
    payload.find({
      collection: 'matches',
      select: {
        label: true,
        home: true,
        away: true,
        kickoff: true,
        status: true,
        round: true,
        stadium: true,
        competition: true,
        apiFixtureId: true,
        homeTeam: true,
        awayTeam: true,
      },
      ...all,
    }),
    payload.count({ collection: 'matches', overrideAccess: true }),
  ])

  const compById = new Map<string, any>((comps.docs as any[]).map((c) => [String(c.id), c]))
  const teamByKey = new Map<string, any>((teams.docs as any[]).map((t) => [key(t.name), t]))
  const teamById = new Map<string, any>((teams.docs as any[]).map((t) => [String(t.id), t]))
  const stadiumByKey = new Map<string, any>((stadiums.docs as any[]).map((s) => [key(s.name), s]))
  const stadiumById = new Map<string, any>((stadiums.docs as any[]).map((s) => [String(s.id), s]))
  const sportNames = new Map<string, string>(
    (sports.docs as any[]).map((s) => [String(s.id), String(s.name)] as [string, string]),
  )
  const sportName = (v: unknown) => sportNames.get(String(idOf(v))) ?? 'no sport'

  // ---- plan (nothing written here) ----
  const plans: Plan[] = []
  const venueMiss = new Map<string, number>()
  const toCreate = new Map<
    string,
    { name: string; gender: string; sport: string; competition: string }
  >()
  const needsGender = new Map<string, { team: string; competition: string }>()
  const conflictKeys = new Set<string>()
  const severalSports = new Set<string>()
  const sportSkipped = new Set<string>() // existing teams of another sport: never linked

  for (const m of matches.docs as any[]) {
    const comp = compById.get(String(idOf(m.competition)))
    const g = sideGender(comp?.gender)
    const cs = idOf(comp?.sport)
    const plan: Plan = { id: m.id, comp }
    for (const side of ['home', 'away'] as const) {
      if (idOf(side === 'home' ? m.homeTeam : m.awayTeam)) continue
      const name = clean(m[side])
      if (!name) continue
      const k = key(name)
      const have = teamByKey.get(k)
      if (have) {
        const ts = idOf(have.sport)
        if (ts && cs && String(ts) !== String(cs)) {
          sportSkipped.add(
            `${have.name} is a ${sportName(ts)} team but ${comp?.name ?? 'the competition'} is a ${sportName(cs)} competition`,
          )
          continue // leave this side unlinked
        }
      } else {
        if (!g) {
          needsGender.set(k, { team: name, competition: comp?.name ?? '(no competition)' })
          continue // leave this side unlinked
        }
        const prev = toCreate.get(k)
        if (!prev)
          toCreate.set(k, { name, gender: g, sport: sportName(cs), competition: comp.name })
        else {
          if (prev.gender !== g) conflictKeys.add(k)
          if (prev.sport !== sportName(cs)) severalSports.add(k)
        }
      }
      plan[side] = name
    }
    if (!idOf(m.stadium)) {
      const hit = stadiumByKey.get(key(m.venue))
      if (hit) plan.stadiumId = hit.id
      else {
        const v = clean(m.venue) || '(no venue entered)'
        venueMiss.set(v, (venueMiss.get(v) ?? 0) + 1)
      }
    }
    if (plan.home || plan.away || plan.stadiumId) plans.push(plan)
  }

  // ---- read-only data checks: missing rounds, stadium clashes and sport mismatches ----
  const noRound: string[] = []
  const sportMismatch: string[] = []
  const slots = new Map<string, any[]>()
  for (const m of everyMatch.docs as any[]) {
    const comp = compById.get(String(idOf(m.competition)))
    const label = m.label || `${m.home ?? ''} v ${m.away ?? ''}`.trim()
    if (!m.apiFixtureId && comp && comp.format !== 'friendly' && !clean(m.round))
      noRound.push(`#${m.id} ${label} (${comp.name}, ${String(m.kickoff).slice(0, 10)})`)
    const sid = idOf(m.stadium)
    if (sid && m.status !== 'postponed') {
      const k = `${sid}|${Math.floor(new Date(m.kickoff).getTime() / 60000)}`
      slots.set(k, [...(slots.get(k) ?? []), m])
    }
    const cs = idOf(comp?.sport)
    for (const side of ['homeTeam', 'awayTeam'] as const) {
      const t = teamById.get(String(idOf(m[side])))
      const ts = idOf(t?.sport)
      if (t && ts && cs && String(ts) !== String(cs))
        sportMismatch.push(
          `#${m.id} ${label}: ${t.name} is a ${sportName(ts)} team, ${comp.name} is a ${sportName(cs)} competition`,
        )
    }
  }
  const clashes = [...slots.entries()]
    .filter(([, list]) => list.length > 1)
    .map(([k, list]) => ({
      stadium: stadiumById.get(k.split('|')[0])?.name ?? `stadium ${k.split('|')[0]}`,
      kickoff: new Date(list[0].kickoff).toISOString(),
      matches: list.map((m) => `#${m.id} ${m.label || `${m.home ?? ''} v ${m.away ?? ''}`.trim()}`),
    }))
  const teamsNoSport = (teams.docs as any[]).filter((t) => idOf(t.sport) == null)

  // ---- apply (only with ?apply=1) ----
  const created: string[] = []
  const errors: string[] = []
  let updated = 0
  let teamLinks = 0
  let stadiumLinks = 0

  // returns the team id, or null when an existing team belongs to another sport
  const ensureTeam = async (
    name: string,
    gender: string | null,
    sportId: any,
  ): Promise<number | null> => {
    const found = teamByKey.get(key(name))
    if (found) {
      const ts = idOf(found.sport)
      if (ts && sportId && String(ts) !== String(sportId)) {
        sportSkipped.add(
          `${found.name} is a ${sportName(ts)} team but the match is in a ${sportName(sportId)} competition`,
        )
        return null
      }
      return found.id
    }
    if (!gender) throw new Error(`no gender for new team "${name}"`)
    if (!sportId) throw new Error(`no sport for new team "${name}"`)
    const made: any = await payload.create({
      collection: 'teams',
      data: { name: clean(name), gender, sport: sportId } as any,
      overrideAccess: true,
    })
    teamByKey.set(key(name), made)
    created.push(clean(name))
    return made.id
  }

  if (apply) {
    for (const p of plans.slice(0, limit)) {
      try {
        const data: any = {}
        const g = sideGender(p.comp?.gender)
        const cs = idOf(p.comp?.sport)
        if (p.home) {
          const id = await ensureTeam(p.home, g, cs)
          if (id) data.homeTeam = id
        }
        if (p.away) {
          const id = await ensureTeam(p.away, g, cs)
          if (id) data.awayTeam = id
        }
        if (p.stadiumId) data.stadium = p.stadiumId
        if (!Object.keys(data).length) continue // nothing left that is safe to write
        await payload.update({
          collection: 'matches',
          id: p.id,
          data,
          depth: 0,
          overrideAccess: true,
          context: { skipStadiumCheck: true, skipClashCheck: true },
        })
        updated++
        teamLinks += (data.homeTeam ? 1 : 0) + (data.awayTeam ? 1 : 0)
        if (data.stadium) stadiumLinks++
      } catch (e) {
        errors.push(`Match ${p.id}: ${String(e).slice(0, 140)}`)
      }
    }
  }

  // ---- read-only gender audit ----
  const teamGender = new Map<string, any>(
    (teams.docs as any[]).map((t) => [String(t.id), t.gender]),
  )
  const [players, noGenderPlayers, noGenderReferees] = await Promise.all([
    payload.find({
      collection: 'squad-players',
      where: { gender: { exists: true } },
      select: { name: true, team: true, gender: true },
      ...all,
    }),
    payload.count({
      collection: 'squad-players',
      where: { gender: { exists: false } },
      overrideAccess: true,
    }),
    payload.count({
      collection: 'referees',
      where: { gender: { exists: false } },
      overrideAccess: true,
    }),
  ])
  const playerConflicts = (players.docs as any[])
    .filter((p) => {
      const tg = teamGender.get(String(idOf(p.team)))
      return (tg === 'men' && p.gender === 'female') || (tg === 'women' && p.gender === 'male')
    })
    .slice(0, 100)
    .map(
      (p) =>
        `${p.name} (${p.gender}) is in team id ${idOf(p.team)} (${teamGender.get(String(idOf(p.team)))})`,
    )

  return Response.json({
    mode: apply ? 'APPLIED this batch' : 'DRY RUN, nothing was changed. Add ?apply=1 to write.',
    matchesInDatabase: totalMatches.totalDocs,
    matchesNeedingAChange: plans.length,
    matchesUpdatedThisRun: updated,
    remaining: apply ? plans.length - updated : plans.length,
    teams: {
      linkedThisRun: teamLinks,
      createdThisRun: created,
      wouldCreate: apply ? undefined : [...toCreate.values()].slice(0, 150),
      wouldCreateCount: toCreate.size,
      needAGenderFirst_mixedCompetition: [...needsGender.values()].slice(0, 100),
      appearInBothMensAndWomensCompetitions: [...conflictKeys].map((k) => toCreate.get(k)?.name),
      newTeamsInCompetitionsOfSeveralSports: [...severalSports].map((k) => toCreate.get(k)?.name),
      notLinkedBecauseOfAnotherSport: [...sportSkipped].slice(0, 100),
    },
    stadiums: {
      linkedThisRun: stadiumLinks,
      venuesMatchingNoStadium: [...venueMiss.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 50)
        .map(([venue, count]) => ({ venue, matches: count })),
    },
    errors: errors.slice(0, 50),
    dataChecks: {
      note: 'Read-only. Worked out before this call writes anything, so run the dry run again after applying.',
      matchesWithNoRound: noRound.length,
      matchesWithNoRoundList: noRound.slice(0, 100),
      stadiumClashes: clashes.length,
      stadiumClashList: clashes.slice(0, 50),
      teamsWithNoSport: teamsNoSport.length,
      teamsWithNoSportList: teamsNoSport.map((t) => t.name).slice(0, 150),
      matchesWithTeamOfAnotherSport: sportMismatch.length,
      matchesWithTeamOfAnotherSportList: sportMismatch.slice(0, 100),
    },
    audit: {
      competitionGenders: (comps.docs as any[]).map((c) => `${c.name}: ${c.gender ?? 'not set'}`),
      teamsWithNoGender: (teams.docs as any[])
        .filter((t) => !t.gender)
        .map((t) => t.name)
        .slice(0, 150),
      playersOnAWrongGenderTeam: playerConflicts,
      playersWithNoGender: noGenderPlayers.totalDocs,
      refereesWithNoGender: noGenderReferees.totalDocs,
    },
  })
}
