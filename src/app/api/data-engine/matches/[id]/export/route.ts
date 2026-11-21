/* eslint-disable @typescript-eslint/no-explicit-any */
import { isAgent, isEditorOrAdmin } from '@/access/roles'
import { authenticateRequest, idOf, jsonError, parseId } from '@/lib/dataEngine/auth'
import { getTierLimits } from '@/lib/dataEngine/tiers'

const csvCell = (v: unknown) => {
  const s = String(v ?? '').replace(/\r?\n/g, ' ')
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s
  return `"${safe.replace(/"/g, '""')}"`
}

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { payload, user } = await authenticateRequest(req)
  if (!user) return jsonError('Authentication required.', 401)
  if (!isAgent(user)) return jsonError('Agent role required.', 403)
  if (!getTierLimits(user).canExportCsv) {
    return jsonError('CSV export requires a Pro or Enterprise plan.', 403)
  }

  const { id } = await context.params
  const am: any = await payload
    .findByID({ collection: 'agent-matches', id: parseId(id), depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!am) return jsonError('Agent match not found.', 404)

  const uid = String(user.id)
  const allowed =
    isEditorOrAdmin(user) ||
    String(idOf(am.createdBy)) === uid ||
    String(idOf(am.homeAgent)) === uid ||
    String(idOf(am.awayAgent)) === uid
  if (!allowed) return jsonError('Not assigned to this match.', 403)

  const ledger = await payload.find({
    collection: 'match-event-ledger',
    where: { agentMatch: { equals: am.id } },
    sort: 'minute',
    limit: 5000,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })

  const header = [
    'eventUuid', 'period', 'minute', 'second', 'teamSide', 'playerName',
    'category', 'eventType', 'outcome', 'subType', 'secondaryPlayerName',
    'ledgerStatus', 'linkedEventUuid', 'revokesEventUuid', 'recordedAt',
  ].join(',')

  const lines = (ledger.docs as any[]).map((r) =>
    [
      r.eventUuid, r.period, r.minute, r.second, r.teamSide, r.playerName,
      r.category, r.eventType, r.outcome, r.subType, r.secondaryPlayerName,
      r.ledgerStatus, r.linkedEventUuid, r.revokesEventUuid, r.recordedAt,
    ]
      .map(csvCell)
      .join(','),
  )

  return new Response([header, ...lines].join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="match-${am.id}-ledger.csv"`,
    },
  })
}