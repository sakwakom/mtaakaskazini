/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { isAgent, isEditorOrAdmin } from '@/access/roles'
import { authenticateRequest, jsonError } from '@/lib/dataEngine/auth'

export async function GET(req: Request) {
  const { payload, user } = await authenticateRequest(req)
  if (!user) return jsonError('Authentication required.', 401)
  if (!isAgent(user)) return jsonError('Agent role required.', 403)

  const where = isEditorOrAdmin(user)
    ? undefined
    : {
        or: [
          { createdBy: { equals: user.id } },
          { homeAgent: { equals: user.id } },
          { awayAgent: { equals: user.id } },
        ],
      }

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