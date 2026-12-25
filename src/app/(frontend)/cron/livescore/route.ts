/**
 * cron/livescore/route.ts
 * The scheduled API job. Inside the fetch windows, and within the daily call cap, it makes one
 * fixtures call per tracked league and season, and saves them. If the plan refuses a request, the
 * refusal is recorded and the rest of the day's API calls are skipped. When budget remains, ONE
 * batched call fetches goals for finished API matches, so top scorers update only with the other
 * API calls. Manual scores and Lock score are respected. Protected by CRON_SECRET. ?force=1 ignores
 * the windows (testing); the daily cap still applies.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { revalidatePath } from 'next/cache'
import type { Payload } from 'payload'
import { getPayloadClient } from '@/lib/articles'
import { NAIROBI } from '@/lib/livescore'
import { PlanError, budget, callApi, planBlocked } from '@/lib/apiFootball'
import { isCronAuthorized } from '@/lib/cronAuth'
import { createRequestId, logRouteEvent } from '@/lib/logger'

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

const EVENT: Record<string, Record<string, string>> = {
  Goal: {
    'Normal Goal': 'goal',
    Penalty: 'penalty',
    'Own Goal': 'own-goal',
    'Missed Penalty': 'penalty-missed',
  },
  Card: { 'Yellow Card': 'yellow', 'Red Card': 'red', 'Second Yellow card': 'second-yellow' },
}

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

async function saveFixture(
  payload: Payload,
  r: any,
  competitionId: number,
  known: Map<number, any>,
) {
  const status = STATUS[r.fixture.status.short] ?? 'scheduled'
  const data = {
    competition: competitionId,
    home: r.teams.home.name as string,
    away: r.teams.away.name as string,
    kickoff: r.fixture.date as string,
    status,
    minute: r.fixture.status.elapsed ? `${r.fixture.status.elapsed}'` : '',
    homeScore: r.goals.home as number | null,
    awayScore: r.goals.away as number | null,
    venue: (r.fixture.venue?.name as string) ?? '',
    apiFixtureId: r.fixture.id as number,
  }
  const m = known.get(r.fixture.id)
  if (!m) {
    await payload.create({ collection: 'matches', data: data as any, overrideAccess: true })
    return 'created'
  }
  if (m.lockScore) return 'locked'
  const changed =
    m.homeScore !== data.homeScore ||
    m.awayScore !== data.awayScore ||
    m.status !== data.status ||
    (m.minute ?? '') !== data.minute ||
    new Date(m.kickoff).getTime() !== new Date(data.kickoff).getTime()
  if (!changed) return 'same'
  await payload.update({ collection: 'matches', id: m.id, data: data as any, overrideAccess: true })
  return 'updated'
}

/** One batched call for the events of up to 20 finished API matches still waiting for them. */
async function syncGoals(
  payload: Payload,
  b: Awaited<ReturnType<typeof budget>>,
  key: string,
): Promise<number | null> {
  const waiting = (
    await payload.find({
      collection: 'matches',
      where: {
        and: [
          { apiFixtureId: { exists: true } },
          { status: { equals: 'finished' } },
          { eventsSynced: { not_equals: true } },
          { lockScore: { not_equals: true } },
        ],
      },
      sort: '-kickoff',
      limit: 20,
      depth: 0,
      overrideAccess: true,
    })
  ).docs as any[]
  if (!waiting.length) return null

  const byFixture = new Map(waiting.map((m) => [m.apiFixtureId as number, m]))
  let saved = 0
  for (const r of await callApi(
    b,
    key,
    `fixtures?ids=${waiting.map((m) => m.apiFixtureId).join('-')}`,
  )) {
    const match = byFixture.get(r.fixture.id)
    if (!match) continue
    const entered = (match.events ?? []).length > 0 // events typed by hand are never overwritten
    const events = entered
      ? undefined
      : (r.events ?? []).flatMap((e: any) => {
          const type = EVENT[e.type]?.[e.detail]
          return type && e.player?.name
            ? [
                {
                  type,
                  team: e.team?.id === r.teams.home.id ? 'home' : 'away',
                  player: e.player.name,
                  minute: e.time?.elapsed ?? undefined,
                },
              ]
            : []
        })
    await payload.update({
      collection: 'matches',
      id: match.id,
      data: { ...(events ? { events } : {}), eventsSynced: true } as any,
      overrideAccess: true,
    })
    saved++
  }
  return saved
}

export async function GET(req: Request) {
  const requestId = createRequestId()
  if (!isCronAuthorized(req)) {
    return new Response('Unauthorized', { status: 401 })
  }
  const force = new URL(req.url).searchParams.get('force') === '1'
  const payload = await getPayloadClient()

  const s = (await payload.findGlobal({ slug: 'livescore-settings', overrideAccess: true })) as {
    enabled?: boolean | null
    lastFetchAt?: string | null
  }
  const apiKey = process.env.FOOTBALL_API_KEY
  if (s.enabled === false) return Response.json({ skipped: 'fetching is switched off' })
  if (!apiKey) return Response.json({ skipped: 'FOOTBALL_API_KEY missing' })
  if (await planBlocked())
    return Response.json({ skipped: 'the plan refused a request earlier today; no calls made' })

  const now = new Date()
  const date = now.toLocaleDateString('en-CA', { timeZone: NAIROBI })
  const time = now.toLocaleTimeString('en-GB', {
    timeZone: NAIROBI,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  const day = DAYS[new Date(`${date}T12:00:00+03:00`).getUTCDay()]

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
  if (!force && Date.now() - last < interval * 60000 - 20000)
    return Response.json({ skipped: `waiting for ${interval} minute interval` })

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
  if (comps.docs.length === 0)
    return Response.json({ skipped: 'no active API competitions set up' })

  const b = await budget()
  const parts: string[] = []
  try {
    for (const c of comps.docs as any[]) {
      if (b.used >= b.limit) {
        parts.push('daily cap reached part way')
        break
      }
      if (!c.apiSeason) {
        parts.push(`${c.name}: set its API season`)
        continue
      }
      const rows = await callApi(
        b,
        apiKey,
        `fixtures?league=${c.apiLeagueId}&season=${c.apiSeason}&date=${date}&timezone=${NAIROBI}`,
      )
      const known = new Map(
        (
          (
            await payload.find({
              collection: 'matches',
              where: { apiFixtureId: { in: rows.map((r) => r.fixture.id) } },
              limit: 500,
              depth: 0,
              overrideAccess: true,
            })
          ).docs as any[]
        ).map((m) => [m.apiFixtureId, m]),
      )
      const counts = { created: 0, updated: 0 }
      for (const r of rows) {
        const outcome = await saveFixture(payload, r, c.id, known)
        if (outcome === 'created') counts.created++
        if (outcome === 'updated') counts.updated++
      }
      parts.push(
        `${c.name}: ${rows.length} fixtures, ${counts.created} new, ${counts.updated} updated`,
      )
    }

    if (b.used < b.limit && !(await planBlocked())) {
      const saved = await syncGoals(payload, b, apiKey)
      if (saved !== null) parts.push(`events saved for ${saved} match(es)`)
    }
  } catch (err) {
    logRouteEvent('error', 'cron.livescore.failed', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
    parts.push(
      err instanceof PlanError
        ? `Plan refused: ${err.message}`
        : `Failed: ${String(err).slice(0, 200)}`,
    )
  }

  const result = parts.join('; ')
  await payload.updateGlobal({
    slug: 'livescore-settings',
    data: { lastResult: `${time} ${result}` },
    overrideAccess: true,
  })
  try {
    revalidatePath('/livescores')
    revalidatePath('/match/[id]', 'page')
  } catch {
    // Non-fatal outside active Next.js cache context
  }
  return Response.json({ requestId, result, used: b.used, limit: b.limit, interval })
}
