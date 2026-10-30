/**
 * cron/set-team-sports/route.ts
 * One-off: sets the sport on teams that have none. Protected by CRON_SECRET. A DRY RUN by default
 * (reports only). Add ?apply=1 to write, and ?limit=N (default 300, max 1000) to write N teams
 * per call.
 * Rules, nothing is guessed: a team with no sport whose name appears only in competitions of ONE
 * sport gets that sport; a team with no sport that has an API-Football team ID is a football team;
 * a team that appears in competitions of several sports, or in none, is listed for you to set by
 * hand. A sport that is already set is never changed. Teams are matched to fixtures by name, the
 * same way the rest of the site does. It also lists teams that have a sport but appear in
 * competitions of another sport, which is data to fix by hand. Delete this file afterwards.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from '@/lib/articles'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const key = (s: unknown) =>
  String(s ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`)
    return new Response('Unauthorized', { status: 401 })

  const url = new URL(req.url)
  const apply = url.searchParams.get('apply') === '1'
  const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 300, 1), 1000)
  const payload = await getPayloadClient()
  const all = { limit: 20000, pagination: false as const, depth: 0, overrideAccess: true }

  const [sports, comps, teams, matches] = await Promise.all([
    payload.find({ collection: 'sports', ...all }),
    payload.find({ collection: 'competitions', ...all }),
    payload.find({ collection: 'teams', ...all }),
    payload.find({
      collection: 'matches',
      select: { competition: true, home: true, away: true },
      ...all,
    }),
  ])

  const rawSport = new Map<string, any>() // sport id as text -> the id as stored
  const sportName = new Map<string, string>()
  for (const s of sports.docs as any[]) {
    rawSport.set(String(s.id), s.id)
    sportName.set(String(s.id), String(s.name))
  }
  const nameOf = (id: unknown) => sportName.get(String(id)) ?? `sport ${String(id)}`
  const footballId = (sports.docs as any[]).find((s) => s.slug === 'football')?.id

  const compSport = new Map<string, string>() // competition id -> sport id (text)
  for (const c of comps.docs as any[]) {
    const sid = idOf(c.sport)
    if (sid != null) compSport.set(String(c.id), String(sid))
  }

  // which sports does each team name play in?
  const seen = new Map<string, Set<string>>()
  for (const m of matches.docs as any[]) {
    const sid = compSport.get(String(idOf(m.competition)))
    if (!sid) continue
    for (const n of [m.home, m.away]) {
      const k = key(n)
      if (!k) continue
      const set = seen.get(k) ?? new Set<string>()
      set.add(sid)
      seen.set(k, set)
    }
  }

  const willSet: { id: number; name: string; sportId: any; why: string }[] = []
  const severalSports: string[] = []
  const noEvidence: string[] = []
  const playingOutside: string[] = []
  let withSport = 0

  for (const t of teams.docs as any[]) {
    const own = idOf(t.sport)
    const found = seen.get(key(t.name))
    if (own != null) {
      withSport++
      if (found) {
        const others = [...found].filter((s) => s !== String(own))
        if (others.length)
          playingOutside.push(
            `${t.name} is a ${nameOf(own)} team but appears in ${others.map(nameOf).join(', ')} competitions`,
          )
      }
      continue
    }
    if (found && found.size === 1) {
      const sid = [...found][0]
      willSet.push({
        id: t.id,
        name: t.name,
        sportId: rawSport.get(sid),
        why: `only appears in ${nameOf(sid)} competitions`,
      })
    } else if (found && found.size > 1) {
      severalSports.push(`${t.name}: ${[...found].map(nameOf).join(', ')}`)
    } else if (t.apiTeamId && footballId != null) {
      willSet.push({
        id: t.id,
        name: t.name,
        sportId: footballId,
        why: 'has an API-Football team ID',
      })
    } else {
      noEvidence.push(t.name)
    }
  }

  let updated = 0
  const errors: string[] = []
  if (apply) {
    for (const w of willSet.slice(0, limit)) {
      try {
        await payload.update({
          collection: 'teams',
          id: w.id,
          data: { sport: w.sportId } as any,
          depth: 0,
          overrideAccess: true,
        })
        updated++
      } catch (e) {
        errors.push(`${w.name}: ${String(e).slice(0, 140)}`)
      }
    }
  }

  return Response.json({
    mode: apply ? 'APPLIED this batch' : 'DRY RUN, nothing was changed. Add ?apply=1 to write.',
    teamsInDatabase: teams.docs.length,
    teamsAlreadyWithASport: withSport,
    teamsWithNoSport: teams.docs.length - withSport,
    willSetCount: willSet.length,
    updatedThisRun: updated,
    remaining: apply ? willSet.length - updated : willSet.length,
    willSet: willSet.slice(0, 200).map((w) => `${w.name} -> ${nameOf(w.sportId)} (${w.why})`),
    setByHand: {
      appearInSeveralSports: severalSports.slice(0, 100),
      noMatchesAndNoApiId: noEvidence.slice(0, 200),
    },
    errors: errors.slice(0, 50),
    dataToFix: { teamsPlayingOutsideTheirSport: playingOutside.slice(0, 100) },
  })
}
