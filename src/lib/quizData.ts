/**
 * quizData.ts
 * Builds verified quiz questions directly from Kaskazini Intel data with zero AI:
 *  - Sports: finished matches, gate reports, teams, competitions, stadiums
 *  - People & places: teams, stadiums, adult-only squad players (strictly enforcing isMinorPlayer
 *    exclusion and youth-team exclusion — under-18 records are NEVER queried or used)
 *  - Startups: live startup profiles and startup raises
 *  - Jobs & events: live jobs and live events
 *  - Stories: published articles across categories
 *  - Mixed: draws across every category above
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from './articles'
import { isMinorPlayer } from './dataEngine/minorSafeguarding'
import { shuffle, shuffleOptions, type GenQuestion } from './quizCore'
import { roundOf, usd } from './raises'

export type DataTopic =
  | 'sports'
  | 'startups'
  | 'jobs-events'
  | 'stories'
  | 'people-places'
  | 'mixed'

export type DataFilter = { topic: DataTopic; days: number; count: number }

const day = (t: any) =>
  new Date(t).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Nairobi',
  })

const monthYear = (t: any) =>
  new Date(t).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Nairobi',
  })

const others = (pool: string[], not: string[], n: number) =>
  shuffle([...new Set(pool.filter(Boolean))].filter((x) => !not.includes(x))).slice(0, n)

function choice(
  prompt: string,
  right: string,
  wrong: string[],
  explanation: string,
  sourceLabel = 'Kaskazini Intel data',
  sourceUrl?: string,
): GenQuestion | null {
  const cleanWrong = [...new Set(wrong.filter((w) => w && w !== right))].slice(0, 3)
  if (!right || cleanWrong.length < 2) return null
  const s = shuffleOptions([right, ...cleanWrong], 0)
  return {
    prompt,
    type: 'choice',
    options: s.options,
    correctIndex: s.correctIndex,
    accepted: [],
    explanation,
    sourceLabel,
    ...(sourceUrl ? { sourceUrl } : {}),
  }
}

export async function generateFromData(
  f: DataFilter,
): Promise<{ ok: true; questions: GenQuestion[] } | { ok: false; error: string }> {
  const payload = await getPayloadClient()
  const since = f.days > 0 ? new Date(Date.now() - f.days * 86400000).toISOString() : null
  const pool: GenQuestion[] = []

  const wantSports = f.topic === 'sports' || f.topic === 'mixed'
  const wantPlaces = f.topic === 'sports' || f.topic === 'people-places' || f.topic === 'mixed'
  const wantAdultPlayers = f.topic === 'people-places' || f.topic === 'mixed'
  const wantStartups = f.topic === 'startups' || f.topic === 'mixed'
  const wantJobsEvents = f.topic === 'jobs-events' || f.topic === 'mixed'
  const wantStories = f.topic === 'stories' || f.topic === 'mixed'

  // ── 1. Matches & Gate Reports ─────────────────────────────────────────────
  if (wantSports) {
    const mWhere: any[] = [
      { status: { equals: 'finished' } },
      { homeScore: { exists: true } },
      { awayScore: { exists: true } },
      { hidden: { not_equals: true } },
    ]
    if (since) mWhere.push({ kickoff: { greater_than: since } })
    const ms = (
      await payload.find({
        collection: 'matches',
        where: { and: mWhere },
        sort: '-kickoff',
        limit: 100,
        depth: 0,
        overrideAccess: true,
      })
    ).docs as any[]
    for (const m of ms) {
      const h = m.homeScore as number
      const a = m.awayScore as number
      const right = h > a ? m.home : a > h ? m.away : 'It was a draw'
      const q = choice(
        `Who won ${m.home} v ${m.away} on ${day(m.kickoff)}?`,
        right,
        [m.home, m.away, 'It was a draw'].filter((x) => x !== right),
        `Final score: ${m.home} ${h}-${a} ${m.away}.`,
        'Kaskazini Intel match results',
      )
      if (q) pool.push(q)
    }

    const gWhere: any = since ? { date: { greater_than: since } } : {}
    const gs = (
      await payload.find({
        collection: 'gate-reports',
        where: gWhere,
        sort: '-date',
        limit: 100,
        depth: 0,
        overrideAccess: true,
      })
    ).docs as any[]
    const clubs = gs.map((g) => String(g.club ?? ''))
    for (const g of gs) {
      const q = choice(
        `Which club reported a gate collection of KES ${Number(g.amount).toLocaleString('en-KE')} against ${g.opponent} on ${day(g.date)}?`,
        g.club,
        others(clubs, [g.club, g.opponent], 3),
        `${g.club} reported KES ${Number(g.amount).toLocaleString('en-KE')}.`,
        'Kaskazini Intel gate reports',
      )
      if (q) pool.push(q)
    }

    // ── Competitions ─────────────────────────────────────────────────────────
    const comps = (
      await payload.find({
        collection: 'competitions',
        where: { active: { not_equals: false } },
        limit: 100,
        depth: 1,
        overrideAccess: true,
      })
    ).docs as any[]
    const compNames = comps.map((c) => String(c.name ?? ''))
    const compCountries = comps.map((c) => String(c.country ?? '')).filter(Boolean)
    const compFormats = comps.map((c) => String(c.format ?? '')).filter(Boolean)
    for (const c of comps) {
      if (c.country) {
        const q = choice(
          `Which country or region hosts the competition "${c.name}"?`,
          String(c.country),
          others(compCountries, [String(c.country)], 3),
          `${c.name} is listed under ${c.country}.`,
          'Kaskazini Intel competitions',
        )
        if (q) pool.push(q)
      }
      if (c.organiser) {
        const orgs = comps.map((x) => String(x.organiser ?? '')).filter(Boolean)
        const q = choice(
          `Which governing body runs "${c.name}"?`,
          String(c.organiser),
          others(orgs, [String(c.organiser)], 3),
          `${c.name} is organised by ${c.organiser}.`,
          'Kaskazini Intel competitions',
        )
        if (q) pool.push(q)
      }
      if (c.format && compNames.length > 3 && compFormats.length > 2) {
        const label = String(c.format).replace(/-/g, ' ')
        const q = choice(
          `What format is "${c.name}"?`,
          label,
          others(
            compFormats.map((x) => x.replace(/-/g, ' ')),
            [label],
            3,
          ),
          `${c.name} uses the ${label} format.`,
          'Kaskazini Intel competitions',
        )
        if (q) pool.push(q)
      }
    }
  }

  // ── 2. Teams & Stadiums ───────────────────────────────────────────────────
  if (wantPlaces) {
    const teams = (
      await payload.find({
        collection: 'teams',
        where: { isYouth: { not_equals: true } },
        limit: 120,
        depth: 1,
        overrideAccess: true,
      })
    ).docs as any[]
    const counties = teams.map((t) => String(t.county ?? '')).filter(Boolean)
    const sports = teams
      .map((t) => (typeof t.sport === 'object' && t.sport ? String(t.sport.name ?? '') : ''))
      .filter(Boolean)
    for (const t of teams) {
      if (t.county) {
        const q = choice(
          `Which Kenyan county is ${t.name} based in?`,
          String(t.county),
          others(counties, [String(t.county)], 3),
          `${t.name} is based in ${t.county} County.`,
          'Kaskazini Intel teams',
        )
        if (q) pool.push(q)
      }
      const sportName = typeof t.sport === 'object' && t.sport ? String(t.sport.name ?? '') : ''
      if (sportName && sports.length >= 4) {
        const q = choice(
          `Which sport does ${t.name} compete in?`,
          sportName,
          others(sports, [sportName], 3),
          `${t.name} competes in ${sportName}.`,
          'Kaskazini Intel teams',
        )
        if (q) pool.push(q)
      }
    }

    const stadiums = (
      await payload.find({
        collection: 'stadiums',
        where: { active: { not_equals: false } },
        limit: 120,
        depth: 0,
        overrideAccess: true,
      })
    ).docs as any[]
    const stCounties = stadiums.map((s) => String(s.county ?? '')).filter(Boolean)
    const stCaps = stadiums
      .filter((s) => typeof s.capacity === 'number' && s.capacity > 0)
      .map((s) => Number(s.capacity).toLocaleString('en-KE'))
    const stOwners = stadiums.map((s) => String(s.managingAuthority ?? '')).filter(Boolean)
    for (const s of stadiums) {
      if (s.county) {
        const q = choice(
          `In which county is ${s.name} located?`,
          String(s.county),
          others(stCounties, [String(s.county)], 3),
          `${s.name} is located in ${s.county} County.`,
          'Kaskazini Intel stadiums',
        )
        if (q) pool.push(q)
      }
      if (typeof s.capacity === 'number' && s.capacity > 0 && stCaps.length >= 4) {
        const capStr = Number(s.capacity).toLocaleString('en-KE')
        const q = choice(
          `What is the listed spectator capacity of ${s.name}?`,
          capStr,
          others(stCaps, [capStr], 3),
          `${s.name} has a listed capacity of ${capStr}.`,
          'Kaskazini Intel stadiums',
        )
        if (q) pool.push(q)
      }
      if (s.managingAuthority && stOwners.length >= 4) {
        const q = choice(
          `Who manages or owns ${s.name}?`,
          String(s.managingAuthority),
          others(stOwners, [String(s.managingAuthority)], 3),
          `${s.name} is managed by ${s.managingAuthority}.`,
          'Kaskazini Intel stadiums',
        )
        if (q) pool.push(q)
      }
    }
  }

  // ── 3. Adult-only Squad Players (STRICT safeguarding!) ────────────────────
  // Uses overrideAccess: false (public read filter) + DB isMinor != true + in-memory isMinorPlayer
  // AND excludes any player linked to a youth team.
  if (wantAdultPlayers) {
    const rawPlayers = (
      await payload.find({
        collection: 'squad-players',
        where: { isMinor: { not_equals: true } },
        limit: 120,
        depth: 1,
        overrideAccess: false,
      })
    ).docs as any[]

    const adultPlayers = rawPlayers.filter((p) => {
      if (!p || !p.name) return false
      if (p.isMinor === true) return false
      if (isMinorPlayer(p)) return false
      const team = typeof p.team === 'object' && p.team ? p.team : null
      if (team?.isYouth === true) return false
      return true
    })

    const teamNames = adultPlayers
      .map((p) => (typeof p.team === 'object' && p.team ? String(p.team.name ?? '') : ''))
      .filter(Boolean)
    const positions = adultPlayers.map((p) => String(p.position ?? '')).filter(Boolean)

    for (const p of adultPlayers) {
      const teamName = typeof p.team === 'object' && p.team ? String(p.team.name ?? '') : ''
      if (teamName) {
        const q = choice(
          `Which senior team does ${p.name} play for?`,
          teamName,
          others(teamNames, [teamName], 3),
          `${p.name} is listed with ${teamName}.`,
          'Kaskazini Intel senior squads',
        )
        if (q) pool.push(q)
      }
      if (p.position && positions.length >= 4) {
        const q = choice(
          `What position does ${p.name}${teamName ? ` (${teamName})` : ''} play?`,
          String(p.position),
          others(positions, [String(p.position)], 3),
          `${p.name} is listed as ${p.position}.`,
          'Kaskazini Intel senior squads',
        )
        if (q) pool.push(q)
      }
    }
  }

  // ── 4. Startups & Startup Raises ──────────────────────────────────────────
  if (wantStartups) {
    const rWhere: any[] = [{ hidden: { not_equals: true } }]
    if (since) rWhere.push({ date: { greater_than: since } })
    const rs = (
      await payload.find({
        collection: 'startup-raises',
        where: { and: rWhere },
        sort: '-date',
        limit: 100,
        depth: 0,
        overrideAccess: true,
      })
    ).docs as any[]
    const names = rs.map((r) => String(r.startup ?? ''))
    const investors = rs.flatMap((r) => (r.investors ?? []).map((i: any) => String(i.name ?? '')))
    for (const r of rs) {
      const q1 = choice(
        `Which startup announced a ${roundOf(r.round).label} raise of ${usd(r.amount)} on ${day(r.date)}?`,
        r.startup,
        others(names, [r.startup], 3),
        `Source: ${r.sourceLabel}.`,
        r.sourceLabel || 'Kaskazini Intel raises',
      )
      if (q1) pool.push(q1)
      const inv = (r.investors ?? []).map((i: any) => String(i.name ?? '')).filter(Boolean)
      if (inv.length) {
        const q2 = choice(
          `Which of these invested in ${r.startup}'s ${roundOf(r.round).label} round?`,
          inv[0],
          others(investors, inv, 3),
          `Source: ${r.sourceLabel}.`,
          r.sourceLabel || 'Kaskazini Intel raises',
        )
        if (q2) pool.push(q2)
      }
    }

    const startups = (
      await payload.find({
        collection: 'startups',
        where: { status: { equals: 'live' } },
        limit: 100,
        depth: 1,
        overrideAccess: true,
      })
    ).docs as any[]
    const niches = startups
      .map((s) => (typeof s.niche === 'object' && s.niche ? String(s.niche.name ?? s.niche.title ?? '') : ''))
      .filter(Boolean)
    const countries = startups.map((s) => String(s.country ?? '')).filter(Boolean)
    const years = startups
      .filter((s) => typeof s.foundedYear === 'number')
      .map((s) => String(s.foundedYear))
    for (const s of startups) {
      const niche =
        typeof s.niche === 'object' && s.niche ? String(s.niche.name ?? s.niche.title ?? '') : ''
      if (niche && niches.length >= 4) {
        const q = choice(
          `Which sector does the startup "${s.name}" focus on?`,
          niche,
          others(niches, [niche], 3),
          `${s.name}: ${s.tagline || niche}.`,
          'Kaskazini Intel startups',
        )
        if (q) pool.push(q)
      }
      if (s.country && countries.length >= 4) {
        const q = choice(
          `Where is the startup "${s.name}" based?`,
          String(s.country),
          others(countries, [String(s.country)], 3),
          `${s.name} is listed in ${s.city ? `${s.city}, ` : ''}${s.country}.`,
          'Kaskazini Intel startups',
        )
        if (q) pool.push(q)
      }
      if (typeof s.foundedYear === 'number' && years.length >= 4) {
        const y = String(s.foundedYear)
        const q = choice(
          `In which year was "${s.name}" founded?`,
          y,
          others(years, [y], 3),
          `${s.name} was founded in ${y}.`,
          'Kaskazini Intel startups',
        )
        if (q) pool.push(q)
      }
    }
  }

  // ── 5. Jobs & Events ──────────────────────────────────────────────────────
  if (wantJobsEvents) {
    const jWhere: any[] = [{ status: { equals: 'live' } }]
    if (since) jWhere.push({ postedAt: { greater_than: since } })
    const jobs = (
      await payload.find({
        collection: 'jobs',
        where: { and: jWhere },
        sort: '-postedAt',
        limit: 80,
        depth: 1,
        overrideAccess: true,
      })
    ).docs as any[]
    const companies = jobs.map((j) => String(j.companyName ?? '')).filter(Boolean)
    const jobModes = jobs.map((j) => String(j.workMode ?? '')).filter(Boolean)
    for (const j of jobs) {
      if (j.companyName && companies.length >= 4) {
        const q = choice(
          `Which company listed the "${j.title}" role on Kaskazini Intel?`,
          String(j.companyName),
          others(companies, [String(j.companyName)], 3),
          `${j.companyName} posted ${j.title}${j.city ? ` (${j.city})` : ''}.`,
          'Kaskazini Intel jobs',
          j.slug ? `/jobs/${j.slug}` : undefined,
        )
        if (q) pool.push(q)
      }
      if (j.workMode && jobModes.length >= 3) {
        const wm = String(j.workMode)
        const q = choice(
          `What work mode is listed for "${j.title}" at ${j.companyName}?`,
          wm,
          others(['remote', 'hybrid', 'onsite'], [wm], 2),
          `This role is listed as ${wm}.`,
          'Kaskazini Intel jobs',
          j.slug ? `/jobs/${j.slug}` : undefined,
        )
        if (q) pool.push(q)
      }
    }

    const eWhere: any[] = [{ status: { equals: 'live' } }]
    if (since) eWhere.push({ startsAt: { greater_than: since } })
    const events = (
      await payload.find({
        collection: 'events',
        where: { and: eWhere },
        sort: '-startsAt',
        limit: 80,
        depth: 0,
        overrideAccess: true,
      })
    ).docs as any[]
    const cities = events.map((e) => String(e.city ?? '')).filter(Boolean)
    const organisers = events.map((e) => String(e.organiser ?? '')).filter(Boolean)
    for (const e of events) {
      if (e.city && cities.length >= 4) {
        const q = choice(
          `In which city is "${e.title}" scheduled to take place?`,
          String(e.city),
          others(cities, [String(e.city)], 3),
          `${e.title} takes place in ${e.city}${e.venue ? ` (${e.venue})` : ''}.`,
          'Kaskazini Intel events',
          e.slug ? `/events/${e.slug}` : undefined,
        )
        if (q) pool.push(q)
      }
      if (e.organiser && organisers.length >= 4) {
        const q = choice(
          `Who is organising "${e.title}"?`,
          String(e.organiser),
          others(organisers, [String(e.organiser)], 3),
          `${e.title} is organised by ${e.organiser}.`,
          'Kaskazini Intel events',
          e.slug ? `/events/${e.slug}` : undefined,
        )
        if (q) pool.push(q)
      }
    }
  }

  // ── 6. Published Stories Across All Categories ────────────────────────────
  if (wantStories) {
    const aWhere: any[] = [{ status: { equals: 'published' } }]
    if (since) aWhere.push({ publishedAt: { greater_than: since } })
    const articles = (
      await payload.find({
        collection: 'articles',
        where: { and: aWhere },
        sort: '-publishedAt',
        limit: 100,
        depth: 1,
        overrideAccess: true,
      })
    ).docs as any[]
    const catTitles = articles
      .map((a) => (typeof a.category === 'object' && a.category ? String(a.category.title ?? '') : ''))
      .filter(Boolean)
    const authorNames = articles
      .map((a) => (typeof a.author === 'object' && a.author ? String(a.author.name ?? '') : ''))
      .filter(Boolean)
    const months = articles
      .filter((a) => a.publishedAt)
      .map((a) => monthYear(a.publishedAt))

    for (const a of articles) {
      const cat =
        typeof a.category === 'object' && a.category ? String(a.category.title ?? '') : ''
      const author = typeof a.author === 'object' && a.author ? String(a.author.name ?? '') : ''
      const url = a.slug ? `/article/${a.slug}` : undefined

      if (cat && catTitles.length >= 4) {
        const q = choice(
          `Which section published the story "${a.title}"?`,
          cat,
          others(catTitles, [cat], 3),
          `Published under ${cat}${a.publishedAt ? ` in ${monthYear(a.publishedAt)}` : ''}.`,
          'Kaskazini Intel story',
          url,
        )
        if (q) pool.push(q)
      }
      if (author && authorNames.length >= 4) {
        const q = choice(
          `Who authored the Kaskazini Intel story "${a.title}"?`,
          author,
          others(authorNames, [author], 3),
          `Written by ${author}.`,
          'Kaskazini Intel story',
          url,
        )
        if (q) pool.push(q)
      }
      if (a.publishedAt && months.length >= 4) {
        const m = monthYear(a.publishedAt)
        const q = choice(
          `When was "${a.title}" published on Kaskazini Intel?`,
          m,
          others(months, [m], 3),
          `Published on ${day(a.publishedAt)}.`,
          'Kaskazini Intel story',
          url,
        )
        if (q) pool.push(q)
      }
    }
  }

  const questions = shuffle(pool).slice(0, f.count)
  if (questions.length < 3) {
    return {
      ok: false,
      error:
        'Not enough site data in that category and period to build a quiz. Try "Everything across the site" or "All time".',
    }
  }
  return { ok: true, questions }
}
