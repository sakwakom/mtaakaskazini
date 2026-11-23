/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { isEditorOrAdmin } from '@/access/roles'
import { authenticateRequest, idOf, jsonError, parseId } from '@/lib/dataEngine/auth'

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { payload, user } = await authenticateRequest(req)
  if (!user) return jsonError('Authentication required.', 401)
  if (!isEditorOrAdmin(user)) return jsonError('Editor or Admin role required.', 403)

  const { id } = await context.params
  const ac: any = await payload
    .findByID({ collection: 'agent-competitions', id: parseId(id), depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!ac) return jsonError('Agent competition not found.', 404)

  const body = await req.json().catch(() => ({}))
  if (body.action === 'reject') {
    const updated = await payload.update({
      collection: 'agent-competitions',
      id: ac.id,
      data: {
        approvalStatus: 'rejected',
        reviewNote: body.reviewNote || undefined,
      } as any,
      overrideAccess: true,
    })
    return NextResponse.json({ competition: updated, promotedCompetitionId: null })
  }

  let promotedCompId = idOf(ac.promotedCompetition)
  if (!promotedCompId) {
    const created = await payload.create({
      collection: 'competitions',
      data: {
        name: ac.name,
        sport: idOf(ac.sport) as any,
        gender: ac.gender || 'men',
        format: ac.format || 'league',
        listing: 'other',
        active: true,
      } as any,
      overrideAccess: true,
    })
    promotedCompId = created.id
  }

  const updated = await payload.update({
    collection: 'agent-competitions',
    id: ac.id,
    data: {
      approvalStatus: 'approved',
      promotedCompetition: promotedCompId,
      reviewNote: body.reviewNote || undefined,
    } as any,
    overrideAccess: true,
  })

  return NextResponse.json({
    approved: true,
    competition: updated,
    promotedCompetitionId: promotedCompId,
  })
}
