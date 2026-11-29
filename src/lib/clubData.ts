/**
 * clubData.ts (server only)
 * Loads everything the club profile page (/sports/teams/[id]) needs, in as few queries as the tab allows.
 * Only the tab being shown loads its own extras: standings need the league tables, squad and stats need
 * line-ups, News needs the tag's stories. Nothing is written. The maths lives in clubStats.ts.
 *   season      ?season= or the club's latest season; ?comp= narrows fixtures, results and stats to one competition
 *   league      the club's league in the chosen season (format "league", most recent match) with its table
 *   squad       players on the books now, plus (for other seasons) everyone in a line-up that season and
 *               anyone whose club history shows a spell at the club in that season
 *   call-ups    club players named in national team call-ups during the CURRENT season, linked through
 *               "Same person as" so a national record counts for his club
 *   stadium     a ground that lists the club under Home teams, else the ground most used for home matches
 *   news        stories carrying the tag whose title (or slug) is the club's name
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Where } from 'payload'
import { getPayloadClient, publishedWhere } from './articles'
import { loadCompetition } from './competitionData'
import { playerMinutes } from './minutes'
import * as S from './clubStats'

export type Tab = 'overview' | 'fixtures' | 'results' | 'standings' | 'squad' | 'stats' | 'news'
export const TABS: [Tab, string][] = [
  ['overview', 'Overview'],
  ['fixtures', 'Fixtures'],
  ['results', 'Results'],
  ['standings', 'Standings'],
  ['squad', 'Squad'],
  ['stats', 'Player stats'],
  ['news', 'News'],
]
export type Params = { tab?: string; season?: string; comp?: string; stat?: string; view?: string }

const url = (v: any): string | null => (v && typeof v === 'object' && v.url ? String(v.url) : null)
const uniq = <T,>(a: T[]) => [...new Set(a)]
const chunk = <T,>(a: T[], n = 200): T[][] => {
  const out: T[][] = []
  for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n))
  return out
}

export async function loadTeamHead(id: number) {
  const payload = await getPayloadClient()
  return (await payload.findByID({ collection: 'teams', id, depth: 1 }).catch(() => null)) as any
}

export async function loadClub(id: number, sp: Params) {
  const payload = await getPayloadClient()
  const team = await loadTeamHead(id)
  if (!team) return null
  const name = String(team.name)
  const tab: Tab = (TABS.find(([k]) => k === sp.tab)?.[0] ?? 'overview') as Tab
  const sportSlug = String(team.sport?.slug ?? '')

  /* ---- every match of the club ---- */
  const raw = (
    await payload.find({
      collection: 'matches',
      where: {
        and: [
          { hidden: { not_equals: true } },
          { or: [{ homeTeam: { equals: id } }, { awayTeam: { equals: id } }] },
        ],
      } as Where,
      select: {
        kickoff: true, status: true, homeScore: true, awayScore: true, home: true, away: true,
        homeTeam: true, awayTeam: true, competition: true, round: true, group: true, events: true,
        isNeutral: true, minute: true, venue: true, note: true,
      } as any,
      sort: '-kickoff',
      limit: 3000,
      pagination: false,
      depth: 0,
    })
  ).docs as any[]

  const compIds = uniq(raw.map((m) => S.idOf(m.competition)).filter(Boolean))
  const comps = compIds.length
    ? ((
        await payload.find({
          collection: 'competitions',
          where: { id: { in: compIds } } as Where,
          depth: 1,
          limit: 500,
          pagination: false,
        })
      ).docs as any[])
    : []
  const compById = new Map<string, any>(comps.map((c) => [String(c.id), c]))
  const compOf = (m: any) => compById.get(String(S.idOf(m.competition)))
  const seasonOfMatch = (m: any) => S.seasonKey(compOf(m), m.kickoff)

  const seasons = S.sortSeasons(raw.map(seasonOfMatch))
  const currentSeason = seasons[0] ?? ''
  const season = sp.season && seasons.includes(sp.season) ? sp.season : currentSeason
  const inSeason = raw.filter((m) => seasonOfMatch(m) === season)
  const seasonComps = uniq(inSeason.map((m) => String(S.idOf(m.competition)))).map((cid) => ({
    id: cid,
    name: String(compById.get(cid)?.name ?? 'Competition'),
  }))
  const compId = seasonComps.some((c) => c.id === sp.comp) ? String(sp.comp) : ''
  const matches = compId ? inSeason.filter((m) => String(S.idOf(m.competition)) === compId) : inSeason
  const rugby = /rugby/i.test(sportSlug) || /rugby/i.test(String(compOf(matches[0] ?? raw[0])?.sport?.slug ?? ''))

  /* ---- opponents' crests ---- */
  const teamIds = uniq(
    raw.flatMap((m) => [S.idOf(m.homeTeam), S.idOf(m.awayTeam)]).filter(Boolean).map(String),
  )
  const teamDocs = (
    await Promise.all(
      chunk(teamIds).map((ids) =>
        payload.find({
          collection: 'teams',
          where: { id: { in: ids } } as Where,
          select: { name: true, logo: true } as any,
          depth: 1,
          limit: ids.length,
          pagination: false,
        }),
      ),
    )
  ).flatMap((r) => r.docs as any[])
  const crests: Record<string, string | null> = {}
  for (const t of teamDocs) crests[String(t.id)] = url(t.logo)
  crests[String(id)] = url(team.logo)

  /* ---- league in the chosen season ---- */
  const leagues = seasonComps
    .map((c) => ({ c, comp: compById.get(c.id) }))
    .filter((x) => x.comp?.format === 'league')
    .map((x) => ({
      ...x,
      last: inSeason.filter((m) => String(S.idOf(m.competition)) === x.c.id).map((m) => m.kickoff).sort().pop() ?? '',
    }))
    .sort((a, b) => String(b.last).localeCompare(String(a.last)))
  const leagueComp = leagues[0]?.comp ?? null
  const series = String(leagueComp?.series ?? '').trim()
  const playedSeasons = series
    ? raw.filter((m) => String(compOf(m)?.series ?? '').trim() === series).map(seasonOfMatch)
    : leagueComp
      ? raw.filter((m) => String(S.idOf(m.competition)) === String(leagueComp.id)).map(seasonOfMatch)
      : []
  const inLeague = S.yearsInLeague(playedSeasons, season)

  let table: S.TablePos | null = null
  let views: any = null
  let teamLinks: Record<string, { id: string; logo: string | null }> = {}
  if (leagueComp && (tab === 'overview' || tab === 'standings')) {
    const data: any = await loadCompetition(Number(leagueComp.id)).catch(() => null)
    views = data?.precomputed?.tables ?? null
    table = views ? S.tablePosition(views.league, [name, team.displayName]) : null
    const names = uniq(
      ((views?.league ?? []) as any[]).flatMap((t: any) => t.rows.map((r: any) => String(r.team))),
    )
    if (names.length) {
      const found = (
        await payload.find({
          collection: 'teams',
          where: { name: { in: names } } as Where,
          select: { name: true, logo: true } as any,
          depth: 1,
          limit: names.length + 5,
          pagination: false,
        })
      ).docs as any[]
      for (const t of found) teamLinks[String(t.name).trim().toLowerCase()] = { id: String(t.id), logo: url(t.logo) }
      for (const [k, v] of Object.entries(data?.logos ?? {})) {
        teamLinks[k] = teamLinks[k] ?? { id: '', logo: String(v) }
      }
    }
  }

  /* ---- squad on the books now ---- */
  const current = (
    await payload.find({
      collection: 'squad-players',
      where: { team: { equals: id } } as Where,
      select: { name: true, shirtNumber: true, position: true, nationality: true, samePerson: true, dateOfBirth: true } as any,
      depth: 0,
      limit: 500,
      pagination: false,
      sort: 'shirtNumber',
    })
  ).docs as any[]

  /* ---- line-ups (squad and stats tabs) ---- */
  let lineups: any[] = []
  if (tab === 'squad' || tab === 'stats') {
    const ids = matches.filter((m) => m.status === 'finished').map((m) => m.id)
    const all = ids.length
      ? ((
          await payload.find({
            collection: 'lineups',
            where: { match: { in: ids } } as Where,
            depth: 0,
            limit: 5000,
            pagination: false,
          })
        ).docs as any[])
      : []
    const bySide = new Map(matches.map((m) => [String(m.id), S.sideOf(m, id, name)]))
    lineups = all.filter((l) => bySide.get(String(S.idOf(l.match))) === l.side)
  }
  const lineupIds = uniq(
    lineups.flatMap((l) =>
      [
        S.idOf(l.goalkeeper),
        ...S.asList(l.starting).map((r) => S.idOf(r.player)),
        ...S.asList(l.startingMore).map((r) => S.idOf(r.player)),
        ...S.asList(l.substitutes).map((r) => S.idOf(r.player)),
      ].filter(Boolean).map(String),
    ),
  )

  /* ---- names for scorers and line-ups ---- */
  const eventIds = uniq(
    matches.flatMap((m) =>
      S.asList(m.events).flatMap((e) => [S.idOf(e.playerRef), S.idOf(e.assistRef)]).filter(Boolean).map(String),
    ),
  )
  const known = new Map<string, any>(current.map((p) => [String(p.id), p]))
  const need = uniq([...eventIds, ...lineupIds]).filter((x) => !known.has(x))
  if (need.length && (tab === 'overview' || tab === 'stats' || tab === 'squad')) {
    const more = (
      await Promise.all(
        chunk(need).map((ids) =>
          payload.find({
            collection: 'squad-players',
            where: { id: { in: ids } } as Where,
            select: { name: true, shirtNumber: true, position: true, nationality: true, samePerson: true } as any,
            depth: 0,
            limit: ids.length,
            pagination: false,
          }),
        ),
      )
    ).flatMap((r) => r.docs as any[])
    for (const p of more) known.set(String(p.id), p)
  }
  const names = new Map<string, string>([...known].map(([k, p]) => [k, String(p.name)]))

  /* ---- player stats ---- */
  const done = matches.filter((m) => m.status === 'finished')
  const pm = tab === 'stats' && lineups.length ? playerMinutes(done, lineups).players : undefined
  const stats = S.playerStats(done, id, name, { rugby, names, pm, lineups })
  const scorers = S.goalsByCompetition(done, id, name, rugby, names, (c: any) =>
    String(compById.get(String(S.idOf(c)))?.name ?? 'Competition'),
  )

  /* ---- squad for the chosen season ---- */
  const range = S.seasonRange(season)
  let squad: any[] = []
  if (tab === 'squad') {
    const mine = new Map<string, any>()
    if (season === currentSeason) for (const p of current) mine.set(String(p.id), p)
    for (const pid of lineupIds) if (known.has(pid)) mine.set(pid, known.get(pid))
    const spells = (
      await payload.find({
        collection: 'squad-players',
        where: { 'clubHistory.team': { equals: id } } as any,
        select: { name: true, shirtNumber: true, position: true, nationality: true, clubHistory: true } as any,
        depth: 0,
        limit: 500,
        pagination: false,
      })
    ).docs as any[]
    for (const p of spells) {
      const hit = S.asList(p.clubHistory).some(
        (h) => String(S.idOf(h.team)) === String(id) && S.overlaps(h, range),
      )
      if (hit) mine.set(String(p.id), p)
    }
    squad = [...mine.values()]
  }

  /* ---- coach ---- */
  let coaches: any[] = []
  if (tab === 'squad') {
    const stints = (
      await payload.find({
        collection: 'coach-stints',
        where: { and: [{ team: { equals: id } }, { role: { equals: 'head-coach' } }] } as Where,
        depth: 1,
        limit: 100,
        pagination: false,
        sort: '-startDate',
      })
    ).docs as any[]
    coaches = stints
      .filter((s) => S.overlaps({ fromDate: s.startDate, toDate: s.endDate }, range))
      .map((s) => s.coach)
      .filter((c) => c && typeof c === 'object')
  }

  /* ---- national team call-ups this season ---- */
  const cur = S.seasonRange(currentSeason)
  let callUps = { count: 0, topTeam: '' }
  if (currentSeason && current.length) {
    const cu = (
      await payload.find({
        collection: 'call-ups',
        where: {
          and: [
            { date: { greater_than_equal: cur.from.toISOString() } },
            { date: { less_than_equal: cur.to.toISOString() } },
          ],
        } as Where,
        depth: 0,
        limit: 500,
        pagination: false,
      })
    ).docs as any[]
    const calledIds = uniq(cu.flatMap((c) => S.asList(c.players).map((r) => String(S.idOf(r.player))).filter(Boolean)))
    const links = new Map<string, string>(current.map((p) => [String(p.id), String(S.idOf(p.samePerson) ?? p.id)]))
    const missing = calledIds.filter((x) => !links.has(x))
    for (const ids of chunk(missing)) {
      const r = (
        await payload.find({
          collection: 'squad-players',
          where: { id: { in: ids } } as Where,
          select: { samePerson: true } as any,
          depth: 0,
          limit: ids.length,
          pagination: false,
        })
      ).docs as any[]
      for (const p of r) links.set(String(p.id), String(S.idOf(p.samePerson) ?? p.id))
    }
    const res = S.calledUp(cu, current.map((p) => String(p.id)), (x) => links.get(x) ?? x, cur)
    const best = [...res.byTeam].sort((a, b) => b[1] - a[1])[0]
    callUps = { count: res.count, topTeam: best?.[0] ?? '' }
  }

  /* ---- home ground ---- */
  let stadium: { id: any; name: string; capacity: number | null; designated: boolean } | null = null
  const owned = (
    await payload.find({
      collection: 'stadiums',
      where: { or: [{ homeTeams: { equals: id } }, { ownerTeam: { equals: id } }] } as Where,
      select: { name: true, capacity: true } as any,
      sort: '-capacity',
      depth: 0,
      limit: 5,
      pagination: false,
    })
  ).docs as any[]
  if (owned[0]) stadium = { id: owned[0].id, name: String(owned[0].name), capacity: owned[0].capacity ?? null, designated: true }
  else {
    const tally = new Map<string, number>()
    for (const m of raw)
      if (S.sideOf(m, id, name) === 'home' && !m.isNeutral && m.venue) {
        const v = typeof m.venue === 'object' ? String(m.venue.id ?? '') : String(m.venue)
        if (v) tally.set(v, (tally.get(v) ?? 0) + 1)
      }
    const bestV = [...tally].sort((a, b) => b[1] - a[1])[0]?.[0]
    if (bestV) {
      const asId = /^\d+$/.test(bestV)
      const g = (
        await payload.find({
          collection: 'stadiums',
          where: (asId ? { id: { equals: Number(bestV) } } : { name: { equals: bestV } }) as Where,
          select: { name: true, capacity: true } as any,
          depth: 0,
          limit: 1,
        })
      ).docs[0] as any
      stadium = g
        ? { id: g.id, name: String(g.name), capacity: g.capacity ?? null, designated: false }
        : asId ? null : { id: null, name: bestV, capacity: null, designated: false }
    }
  }

  /* ---- stories ---- */
  let stories: any[] = []
  let tagTitle = name
  {
    const tag = (
      await payload.find({
        collection: 'tags',
        where: { or: [{ title: { equals: name } }, { slug: { equals: S.slugify(name) } }] } as Where,
        depth: 0,
        limit: 1,
      })
    ).docs[0] as any
    if (tag) {
      tagTitle = String(tag.title)
      stories = (
        await payload.find({
          collection: 'articles',
          where: publishedWhere([{ tags: { in: [tag.id] } }]),
          sort: '-publishedAt',
          limit: tab === 'news' ? 30 : 3,
          depth: 1,
        })
      ).docs as any[]
    }
  }

  return {
    id, team, name, tab, sportSlug, rugby, logo: url(team.logo), crests,
    seasons, currentSeason, season, seasonComps, compId, matches, form: S.formString(inSeason, id, name),
    compName: (m: any) => String(compOf(m)?.name ?? ''),
    league: leagueComp ? { id: leagueComp.id, name: String(leagueComp.name) } : null,
    inLeague, table, views, teamLinks,
    current, squadSize: current.length, squad, coaches, known,
    stats, scorers, callUps, stadium, stories, tagTitle,
    honours: S.asList(team.honours),
  }
}

export type ClubData = NonNullable<Awaited<ReturnType<typeof loadClub>>>
