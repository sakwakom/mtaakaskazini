/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { isAgent, isEditorOrAdmin, isSuperAgent } from '@/access/roles'
import { authenticateRequest, idOf, jsonError } from '@/lib/dataEngine/auth'
import { enqueueOutboxEvent } from '@/lib/dataEngine/ledger'
import { createRequestId, logDataEngine } from '@/lib/dataEngine/logger'
import { publishDataEngineEvent } from '@/lib/dataEngine/resilience'
import { getScopedMatchesWhere } from '@/lib/dataEngine/scope'
import { validateFilmUrl } from '@/lib/dataEngine/urlSafety'

export async function GET(req: Request) {
  const requestId = createRequestId()
  try {
    const { payload, user } = await authenticateRequest(req)
    if (!user) return jsonError('Authentication required.', 401)
    if (!isAgent(user)) return jsonError('Agent role required.', 403)

    const where = await getScopedMatchesWhere(payload, user)

    const res = await payload.find({
      collection: 'agent-matches',
      where: where as any,
      sort: '-kickoff',
      limit: 100,
      depth: 1,
      overrideAccess: true,
    })

    return NextResponse.json({ matches: res.docs })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to list matches.'
    logDataEngine('error', 'matches.list_failed', { requestId, error: message })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const requestId = createRequestId()
  try {
    const { payload, user } = await authenticateRequest(req)
    if (!user) return jsonError('Authentication required.', 401)
    if (!isAgent(user)) return jsonError('Agent role required.', 403)

    const body = await req.json().catch(() => null)
    const isSandbox = Boolean(body?.isSandbox)
    const hasHome = Boolean(body?.homeName || body?.homeTeam)
    const hasAway = Boolean(body?.awayName || body?.awayTeam)
    if (!body?.sport || !body?.kickoff || !hasHome || !hasAway) {
      return jsonError('sport, kickoff, homeName/homeTeam, and awayName/awayTeam are required.')
    }

    if (body.homeTeam && body.awayTeam && String(body.homeTeam) === String(body.awayTeam)) {
      return jsonError('Home and Away cannot be the same team.')
    }

    let safeFilmUrl: string | undefined
    if (typeof body.filmUrl === 'string' && body.filmUrl.trim()) {
      const urlCheck = validateFilmUrl(body.filmUrl)
      if (!urlCheck.ok) return jsonError(urlCheck.error, 400)
      safeFilmUrl = urlCheck.url
    }

    const [homeTeamDoc, awayTeamDoc]: [any, any] = await Promise.all([
      body.homeTeam
        ? payload.findByID({ collection: 'teams', id: body.homeTeam, depth: 0, overrideAccess: true }).catch(() => null)
        : Promise.resolve(null),
      body.awayTeam
        ? payload.findByID({ collection: 'teams', id: body.awayTeam, depth: 0, overrideAccess: true }).catch(() => null)
        : Promise.resolve(null),
    ])

    if (body.homeTeam && !homeTeamDoc) return jsonError('Home team not found.', 404)
    if (body.awayTeam && !awayTeamDoc) return jsonError('Away team not found.', 404)

    if (homeTeamDoc?.gender && awayTeamDoc?.gender && homeTeamDoc.gender !== awayTeamDoc.gender) {
      return jsonError('Cannot create a match between teams of different genders.')
    }

    if (!isSandbox && body.competition) {
      const compDoc: any = await payload
        .findByID({ collection: 'competitions', id: body.competition, depth: 0, overrideAccess: true })
        .catch(() => null)
      if (!compDoc) return jsonError('Competition not found.', 404)

      if (compDoc.gender === 'men' || compDoc.gender === 'women') {
        if (homeTeamDoc?.gender && homeTeamDoc.gender !== compDoc.gender) {
          return jsonError(`Home team gender (${homeTeamDoc.gender}) does not match competition gender (${compDoc.gender}).`)
        }
        if (awayTeamDoc?.gender && awayTeamDoc.gender !== compDoc.gender) {
          return jsonError(`Away team gender (${awayTeamDoc.gender}) does not match competition gender (${compDoc.gender}).`)
        }
      }

      const et = Array.isArray(compDoc.entryTeams) ? compDoc.entryTeams.map(idOf).filter(Boolean) : []
      const er = Array.isArray(compDoc.entries)
        ? compDoc.entries.filter((e: any) => !e?.eliminated).map((e: any) => idOf(e?.team)).filter(Boolean)
        : []
      const enteredIds = Array.from(new Set([...et, ...er].map(String)))
      if (enteredIds.length > 0) {
        const enteredSet = new Set(enteredIds)
        if (!homeTeamDoc || !awayTeamDoc) {
          return jsonError('This competition locks entries: pick both Home and Away teams from the entered teams.')
        }
        if (!enteredSet.has(String(homeTeamDoc.id)) || !enteredSet.has(String(awayTeamDoc.id))) {
          return jsonError('Selected teams must be entered in this competition.')
        }
      }
    }

    if (!isSandbox && body.agentCompetition) {
      const acDoc: any = await payload
        .findByID({ collection: 'agent-competitions', id: body.agentCompetition, depth: 0, overrideAccess: true })
        .catch(() => null)
      if (!acDoc) return jsonError('Agent competition not found.', 404)

      if (acDoc.gender === 'men' || acDoc.gender === 'women') {
        if (homeTeamDoc?.gender && homeTeamDoc.gender !== acDoc.gender) {
          return jsonError(`Home team gender (${homeTeamDoc.gender}) does not match tournament gender (${acDoc.gender}).`)
        }
        if (awayTeamDoc?.gender && awayTeamDoc.gender !== acDoc.gender) {
          return jsonError(`Away team gender (${awayTeamDoc.gender}) does not match tournament gender (${acDoc.gender}).`)
        }
      }
    }

    const resolvedHomeName = String(body.homeName || homeTeamDoc?.displayName || homeTeamDoc?.name || '').trim()
    const resolvedAwayName = String(body.awayName || awayTeamDoc?.displayName || awayTeamDoc?.name || '').trim()
    if (!resolvedHomeName || !resolvedAwayName) {
      return jsonError('Both Home and Away team names are required.')
    }

    const assignedAgents =
      (isSuperAgent(user) || isEditorOrAdmin(user)) && Array.isArray(body.assignedAgents)
        ? body.assignedAgents
        : undefined

    const created = await payload.create({
      collection: 'agent-matches',
      data: {
        sport: body.sport,
        sportKind: body.sportKind === 'rugby' ? 'rugby' : 'football',
        kickoff: body.kickoff,
        isSandbox,
        globalMatch: isSandbox ? undefined : body.globalMatch || undefined,
        competition: isSandbox ? undefined : body.competition || undefined,
        agentCompetition: isSandbox ? undefined : body.agentCompetition || undefined,
        homeTeam: body.homeTeam || undefined,
        awayTeam: body.awayTeam || undefined,
        homeName: resolvedHomeName,
        awayName: resolvedAwayName,
        collectionMode: body.collectionMode === 'dual-agent' ? 'dual-agent' : 'single-agent',
        createdBy: user.id,
        homeAgent: body.homeAgent || user.id,
        awayAgent: body.awayAgent || undefined,
        assignedAgents,
        homeRoster: Array.isArray(body.homeRoster) ? body.homeRoster : [],
        awayRoster: Array.isArray(body.awayRoster) ? body.awayRoster : [],
        filmUrl: safeFilmUrl,
        filmFormation: body.filmFormation ? String(body.filmFormation).trim() : undefined,
        filmNotes: body.filmNotes ? String(body.filmNotes).trim() : undefined,
        videoSegments: Array.isArray(body.videoSegments) ? body.videoSegments : undefined,
        homeAttackDirection1H: body.homeAttackDirection1H === 'rtl' ? 'rtl' : 'ltr',
        taggingState: safeFilmUrl ? 'tagging' : 'queued',
        liveSyncApproved: isEditorOrAdmin(user) ? Boolean(body.liveSyncApproved) : false,
        approvalStatus: body.submitForReview ? 'pending_review' : 'draft',
      } as any,
      overrideAccess: true,
    })

    const outboxRes = await enqueueOutboxEvent(payload, {
      eventType: 'MatchCreated',
      topic: 'match.state.changed',
      aggregateId: created.id,
      data: { isSandbox, taggingState: (created as any).taggingState, createdBy: user.id },
    })

    publishDataEngineEvent({
      topic: 'match.state.changed',
      matchId: String(created.id),
      payload: { taggingState: (created as any).taggingState, isSandbox },
      emittedAt: new Date().toISOString(),
    })

    return NextResponse.json({ match: created, outboxQueued: outboxRes.ok }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create match.'
    logDataEngine('error', 'matches.create_failed', { requestId, error: message })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}
