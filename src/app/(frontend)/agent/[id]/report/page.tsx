/* eslint-disable @typescript-eslint/no-explicit-any */
import { notFound, redirect } from 'next/navigation'
import { isAgent } from '@/access/roles'
import { MatchReportView } from '@/components/dataEngine/MatchReportView'
import { getPayloadClient } from '@/lib/articles'
import { getDataEngineUser } from '@/lib/auth'
import { compileMatchLedger, type LedgerRow } from '@/lib/dataEngine/compiler'
import { canAccessAgentMatch } from '@/lib/dataEngine/scope'
import { getTierLimits, isBillingEnforced } from '@/lib/dataEngine/tiers'

export const dynamic = 'force-dynamic'
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export default async function CollectReportPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const payload = await getPayloadClient()
  const user: any = await getDataEngineUser(payload)
  if (!user) redirect(`/login?next=${encodeURIComponent(`/agent/${id}/report`)}`)
  if (!isAgent(user)) redirect('/agent')
  const am: any = await payload
    .findByID({
      collection: 'agent-matches',
      id: /^\d+$/.test(id) ? Number(id) : id,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  if (!am) notFound()

  const allowed = await canAccessAgentMatch(payload, user, am)
  if (!allowed) notFound()

  const sportKind = am.sportKind === 'rugby' ? 'rugby' : 'football'
  const ledgerRes = await payload.find({
    collection: 'match-event-ledger',
    where: { agentMatch: { equals: am.id } },
    sort: 'minute',
    limit: 5000,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })

  const rows: LedgerRow[] = (ledgerRes.docs as any[]).map((d) => ({
    eventUuid: d.eventUuid,
    sportKind: (d.sportKind || sportKind) as 'football' | 'rugby',
    teamSide: d.teamSide,
    playerSlot: d.playerSlot,
    squadPlayerId: idOf(d.squadPlayer),
    playerName: d.playerName,
    category: d.category,
    eventType: d.eventType,
    outcome: d.outcome,
    subType: d.subType,
    secondaryPlayerSlot: d.secondaryPlayerSlot,
    secondaryPlayerName: d.secondaryPlayerName,
    minute: Number(d.minute ?? 0),
    second: Number(d.second ?? 0),
    period: d.period,
    pitchX: d.pitchX,
    pitchY: d.pitchY,
    endX: d.endX,
    endY: d.endY,
    videoStartMs: d.videoStartMs,
    videoEndMs: d.videoEndMs,
    xgValue: d.xgValue,
    source: d.source,
    verificationStatus: d.verificationStatus,
    ledgerStatus: d.ledgerStatus,
    linkedEventUuid: d.linkedEventUuid,
    revokesEventUuid: d.revokesEventUuid,
    supersedesEventUuid: d.supersedesEventUuid,
    note: d.note,
    recordedAt: d.recordedAt,
  }))

  const acId = idOf(am.agentCompetition)
  const ac: any = acId
    ? await payload
        .findByID({ collection: 'agent-competitions', id: acId, depth: 0, overrideAccess: true })
        .catch(() => null)
    : null

  const compiled = compileMatchLedger(rows, sportKind, {
    rosters: {
      home: Array.isArray(am.homeRoster) ? am.homeRoster : [],
      away: Array.isArray(am.awayRoster) ? am.awayRoster : [],
    },
  })
  const limits = getTierLimits(user)

  return (
    <MatchReportView
      matchId={String(am.id)}
      homeName={am.homeName}
      awayName={am.awayName}
      kickoff={am.kickoff}
      status={am.status || 'scheduled'}
      compiled={compiled}
      events={rows}
      canExportCsv={!isBillingEnforced() || limits.canExportCsv}
      canExportPdf={!isBillingEnforced() || limits.canExportPdf}
      anonymizeMinorsPublic={Boolean(ac?.anonymizeMinorsPublic)}
    />
  )
}