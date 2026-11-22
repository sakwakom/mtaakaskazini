/* eslint-disable @typescript-eslint/no-explicit-any */
import { notFound, redirect } from 'next/navigation'
import { isAgent, isEditorOrAdmin } from '@/access/roles'
import { MatchReportView } from '@/components/dataEngine/MatchReportView'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { compileMatchLedger, type LedgerRow } from '@/lib/dataEngine/compiler'
import { getTierLimits } from '@/lib/dataEngine/tiers'

export const dynamic = 'force-dynamic'
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export default async function CollectReportPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const user: any = await getCurrentUser()
  if (!user) redirect(`/login?next=${encodeURIComponent(`/collect/${id}/report`)}`)
  if (!isAgent(user)) redirect('/collect')

  const payload = await getPayloadClient()
  const am: any = await payload
    .findByID({
      collection: 'agent-matches',
      id: /^\d+$/.test(id) ? Number(id) : id,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  if (!am) notFound()

  const uid = String(user.id)
  const allowed =
    isEditorOrAdmin(user) ||
    String(idOf(am.createdBy)) === uid ||
    String(idOf(am.homeAgent)) === uid ||
    String(idOf(am.awayAgent)) === uid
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
    ledgerStatus: d.ledgerStatus,
    linkedEventUuid: d.linkedEventUuid,
    revokesEventUuid: d.revokesEventUuid,
    recordedAt: d.recordedAt,
  }))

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
      canExportCsv={limits.canExportCsv}
      canExportPdf={limits.canExportPdf}
    />
  )
}