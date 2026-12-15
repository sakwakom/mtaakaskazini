/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isStaff } from '@/access/roles'
import { createRequestId, logRouteEvent } from '@/lib/logger'

export async function GET(req: Request) {
  const requestId = createRequestId()
  try {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (!isStaff(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { searchParams } = new URL(req.url)
    const compId = searchParams.get('competitionId')
    const teamId = searchParams.get('teamId')

    if (!compId || !teamId) {
      return NextResponse.json({ error: 'Missing params' }, { status: 400 })
    }

    const payload = await getPayloadClient()
    const matches = await payload.find({
      collection: 'matches',
      where: {
        and: [
          { competition: { equals: compId } },
          { or: [{ homeTeam: { equals: teamId } }, { awayTeam: { equals: teamId } }] },
        ],
      },
      limit: 1000,
      depth: 1,
      overrideAccess: false,
      user,
      sort: 'round',
    })

    const rounds = Array.from(new Set(matches.docs.map((m: any) => m.round).filter(Boolean))).sort()
    const eventTypes = new Set<string>()
    const playerTotals: Record<string, Record<string, number>> = {}
    const quarters = ['0-15', '16-30', '31-45', '46-60', '61-75', '76-90']
    const quarterTotals: Record<string, Record<string, number>> = {}
    const eventsByRound: Record<string, Record<string, number>> = {}

    matches.docs.forEach((m: any) => {
      const r = m.round || 'Unknown'
      if (!eventsByRound[r]) eventsByRound[r] = {}
      if (!quarterTotals[r]) quarterTotals[r] = {}

      if (Array.isArray(m.events)) {
        m.events.forEach((ev: any) => {
          if (ev.teamRef && ev.teamRef.id !== teamId && ev.teamRef !== teamId) return

          const type = ev.type || 'Unknown'
          eventTypes.add(type)

          eventsByRound[r][type] = (eventsByRound[r][type] || 0) + 1

          const pName = ev.playerRef?.name || ev.player || 'Unknown Player'
          if (!playerTotals[pName]) playerTotals[pName] = {}
          playerTotals[pName][type] = (playerTotals[pName][type] || 0) + 1

          const min = Number(ev.minute || 0)
          let q = '0-15'
          if (min > 75) q = '76-90'
          else if (min > 60) q = '61-75'
          else if (min > 45) q = '46-60'
          else if (min > 30) q = '31-45'
          else if (min > 15) q = '16-30'

          quarterTotals[r][q] = (quarterTotals[r][q] || 0) + 1
        })
      }
    })

    return NextResponse.json({
      rounds,
      eventTypes: Array.from(eventTypes).sort(),
      eventsByRound,
      quarterTotals,
      quarters,
      playerTotals,
    })
  } catch (err) {
    logRouteEvent('error', 'admin_dashboard.team_stats.failed', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ error: 'Failed to load team stats', requestId }, { status: 500 })
  }
}
