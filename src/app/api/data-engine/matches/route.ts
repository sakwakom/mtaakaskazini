/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { isAgent, isEditorOrAdmin } from '@/access/roles'
import { authenticateRequest, idOf, jsonError } from '@/lib/dataEngine/auth'
import { getScopedMatchesWhere } from '@/lib/dataEngine/scope'

export async function GET(req: Request) {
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
}

export async function POST(req: Request) {
  const { payload, user } = await authenticateRequest(req)
  if (!user) return jsonError('Authentication required.', 401)
  if (!isAgent(user)) return jsonError('Agent role required.', 403)

  const body = await req.json().catch(() => null)
  if (!body?.sport || !body?.kickoff || !body?.homeName || !body?.awayName) {
    return jsonError('sport, kickoff, homeName, and awayName are required.')
  }

  if (body.homeTeam && body.awayTeam && String(body.homeTeam) === String(body.awayTeam)) {
    return jsonError('Home and Away cannot be the same team.')
  }

  const [homeTeamDoc, awayTeamDoc]: any[] = await Promise.all([
    body.homeTeam
      ? payload.findByID({ collection: 'teams', id: body.homeTeam, depth: 0, overrideAccess: true }).catch(() => null)
      : Promise.resolve(null),
    body.awayTeam
      ? payload.findByID({ collection: 'teams', id: body.awayTeam, depth: 0, overrideAccess: true }).catch(() => null)
      : Promise.resolve(null),
  ])
  if (body.homeTeam && !homeTeamDoc) return jsonError('Home team not found.', 404)
  if (body.awayTeam && !awayTeamDoc) return jsonError('Away team not found.', 404)

  if (homeTeamDoc?.sport && String(idOf(homeTeamDoc.sport)) !== String(body.sport)) {
    return jsonError('Home team belongs to a different sport.')
  }
  if (awayTeamDoc?.sport && String(idOf(awayTeamDoc.sport)) !== String(body.sport)) {
    return jsonError('Away team belongs to a different sport.')
  }
  if (homeTeamDoc?.gender && awayTeamDoc?.gender && homeTeamDoc.gender !== awayTeamDoc.gender) {
    return jsonError('Cannot create a match between teams of different genders.')
  }

  if (body.competition) {
    const comp: any = await payload
      .findByID({ collection: 'competitions', id: body.competition, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!comp) return jsonError('Competition not found.', 404)
    if (comp.gender === 'men' || comp.gender === 'women') {
      if (homeTeamDoc?.gender && homeTeamDoc.gender !== comp.gender) {
        return jsonError('Home team gender does not match the selected competition.')
      }
      if (awayTeamDoc?.gender && awayTeamDoc.gender !== comp.gender) {
        return jsonError('Away team gender does not match the selected competition.')
      }
    }
    const et = Array.isArray(comp.entryTeams) ? comp.entryTeams.map(idOf).filter(Boolean) : []
    const er = Array.isArray(comp.entries)
      ? comp.entries.filter((e: any) => !e?.eliminated).map((e: any) => idOf(e?.team)).filter(Boolean)
      : []
    const enteredTeamIds = new Set([...et, ...er].map(String))
    if (enteredTeamIds.size > 0) {
      if (!homeTeamDoc || !awayTeamDoc) {
        return jsonError('This competition locks entries: pick both Home and Away teams from the competition.')
      }
      if (!enteredTeamIds.has(String(homeTeamDoc.id)) || !enteredTeamIds.has(String(awayTeamDoc.id))) {
        return jsonError('Selected teams must be entered in this competition.')
      }
    }
  }

  if (body.agentCompetition) {
    const ac: any = await payload
      .findByID({ collection: 'agent-competitions', id: body.agentCompetition, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!ac) return jsonError('Agent competition not found.', 404)
    if (ac.gender === 'men' || ac.gender === 'women') {
      if (homeTeamDoc?.gender && homeTeamDoc.gender !== ac.gender) {
        return jsonError('Home team gender does not match the selected private competition.')
      }
      if (awayTeamDoc?.gender && awayTeamDoc.gender !== ac.gender) {
        return jsonError('Away team gender does not match the selected private competition.')
      }
    }
  }

  const created = await payload.create({
    collection: 'agent-matches',
    data: {
      sport: body.sport,
      sportKind: body.sportKind === 'rugby' ? 'rugby' : 'football',
      kickoff: body.kickoff,
      globalMatch: body.globalMatch || undefined,
      competition: body.competition || undefined,
      agentCompetition: body.agentCompetition || undefined,
      homeTeam: body.homeTeam || undefined,
      awayTeam: body.awayTeam || undefined,
      homeName: String(body.homeName).trim(),
      awayName: String(body.awayName).trim(),
      collectionMode: body.collectionMode === 'dual-agent' ? 'dual-agent' : 'single-agent',
      createdBy: user.id,
      homeAgent: body.homeAgent || user.id,
      awayAgent: body.awayAgent || undefined,
      homeRoster: Array.isArray(body.homeRoster) ? body.homeRoster : [],
      awayRoster: Array.isArray(body.awayRoster) ? body.awayRoster : [],
      liveSyncApproved: isEditorOrAdmin(user) ? Boolean(body.liveSyncApproved) : false,
      approvalStatus: body.submitForReview ? 'pending_review' : 'draft',
    } as any,
    overrideAccess: true,
  })

  return NextResponse.json({ match: created }, { status: 201 })
}