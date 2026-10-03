import { getPayloadClient } from '@/lib/articles'
import { NAIROBI } from '@/lib/livescore'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

type Status = 'scheduled' | 'live' | 'halftime' | 'finished' | 'postponed'
const STATUS: Record<string, Status> = {
  NS: 'scheduled',
  TBD: 'scheduled',
  '1H': 'live',
  '2H': 'live',
  ET: 'live',
  BT: 'live',
  P: 'live',
  LIVE: 'live',
  INT: 'live',
  HT: 'halftime',
  FT: 'finished',
  AET: 'finished',
  PEN: 'finished',
  AWD: 'finished',
  WO: 'finished',
  PST: 'postponed',
  CANC: 'postponed',
  ABD: 'postponed',
  SUSP: 'postponed',
}
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 })
  }
  const force = new URL(req.url).searchParams.get('force') === '1' // testing: ignore windows
  const payload = await getPayloadClient()

  const s = (await payload.findGlobal({ slug: 'livescore-settings', overrideAccess: true })) as {
    enabled?: boolean | null
    dailyLimit?: number | null
    usageDate?: string | null
    usageCount?: number | null
    lastFetchAt?: string | null
  }
  const apiKey = process.env.FOOTBALL_API_KEY
  if (s.enabled === false) return Response.json({ skipped: 'fetching is switched off' })
  if (!apiKey) return Response.json({ skipped: 'FOOTBALL_API_KEY missing' })

  // current Nairobi date, time and weekday
  const now = new Date()
  const date = now.toLocaleDateString('en-CA', { timeZone: NAIROBI })
  const time = now.toLocaleTimeString('en-GB', {
    timeZone: NAIROBI,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  const day = DAYS[new Date(`${date}T12:00:00+03:00`).getUTCDay()]

  // which windows cover right now?
  const wins = await payload.find({
    collection: 'fetch-windows',
    where: { active: { equals: true } },
    limit: 200,
    depth: 0,
    overrideAccess: true,
  })
  const covering = wins.docs.filter((w) => {
    if (!(w.startTime <= time && time < w.endTime)) return false
    return w.repeat === 'once' ? w.date === date : (w.days ?? []).includes(day as never)
  })
  if (!force && covering.length === 0)
    return Response.json({ skipped: 'outside fetch windows', date, time })

  const interval = covering.length ? Math.min(...covering.map((w) => w.intervalMinutes)) : 1
  const last = s.lastFetchAt ? new Date(s.lastFetchAt).getTime() : 0
  if (!force && Date.now() - last < interval * 60000 - 20000) {
    return Response.json({ skipped: `waiting for ${interval} minute interval` })
  }

  // daily budget
  const used = s.usageDate === date ? (s.usageCount ?? 0) : 0
  const limit = s.dailyLimit ?? 90
  if (used >= limit) return Response.json({ skipped: 'daily call limit reached', used, limit })

  // which leagues do we track?
  const comps = await payload.find({
    collection: 'competitions',
    where: {
      and: [
        { source: { equals: 'api' } },
        { active: { equals: true } },
        { apiLeagueId: { exists: true } },
      ],
    },
    limit: 200,
    depth: 0,
    overrideAccess: true,
  })
  const byLeague = new Map(comps.docs.map((c) => [c.apiLeagueId as number, c.id]))
  if (byLeague.size === 0) return Response.json({ skipped: 'no active API competitions set up' })

  // the one API call (counted before it is made)
  await payload.updateGlobal({
    slug: 'livescore-settings',
    data: { usageDate: date, usageCount: used + 1, lastFetchAt: now.toISOString() },
    overrideAccess: true,
  })

  let result = ''
  try {
    const res = await fetch(
      `https://v3.football.api-sports.io/fixtures?date=${date}&timezone=${NAIROBI}`,
      {
        headers: { 'x-apisports-key': apiKey },
        cache: 'no-store',
      },
    )
    if (!res.ok) throw new Error(`API returned ${res.status}`)
    const json = await res.json()
    const apiErrors =
      json.errors &&
      (Array.isArray(json.errors) ? json.errors.length : Object.keys(json.errors).length)
    if (apiErrors) throw new Error(`API error: ${JSON.stringify(json.errors).slice(0, 200)}`)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = ((json.response ?? []) as any[]).filter((r) => byLeague.has(r.league?.id))
    const ids = rows.map((r) => r.fixture.id as number)
    const existing = ids.length
      ? await payload.find({
          collection: 'matches',
          where: { apiFixtureId: { in: ids } },
          limit: 500,
          depth: 0,
          overrideAccess: true,
        })
      : { docs: [] }
    const known = new Map(existing.docs.map((m) => [m.apiFixtureId, m]))

    let created = 0,
      updated = 0
    for (const r of rows) {
      const data = {
        competition: byLeague.get(r.league.id)!,
        home: r.teams.home.name as string,
        away: r.teams.away.name as string,
        kickoff: r.fixture.date as string,
        status: STATUS[r.fixture.status.short] ?? 'scheduled',
        minute: r.fixture.status.elapsed ? `${r.fixture.status.elapsed}'` : '',
        homeScore: r.goals.home as number | null,
        awayScore: r.goals.away as number | null,
        venue: (r.fixture.venue?.name as string) ?? '',
        apiFixtureId: r.fixture.id as number,
      }
      const m = known.get(r.fixture.id)
      if (!m) {
        await payload.create({ collection: 'matches', data, overrideAccess: true })
        created++
      } else if (!m.lockScore) {
        const changed =
          m.homeScore !== data.homeScore ||
          m.awayScore !== data.awayScore ||
          m.status !== data.status ||
          (m.minute ?? '') !== data.minute ||
          new Date(m.kickoff).getTime() !== new Date(data.kickoff).getTime()
        if (changed) {
          await payload.update({ collection: 'matches', id: m.id, data, overrideAccess: true })
          updated++
        }
      }
    }
    result = `OK: ${rows.length} fixtures, ${created} new, ${updated} updated`
  } catch (err) {
    result = `Failed: ${String(err).slice(0, 200)}`
  }

  await payload.updateGlobal({
    slug: 'livescore-settings',
    data: { lastResult: `${time} ${result}` },
    overrideAccess: true,
  })
  return Response.json({ result, used: used + 1, limit, interval })
}
