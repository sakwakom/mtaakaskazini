/* eslint-disable @typescript-eslint/no-explicit-any */
import { notFound, redirect } from 'next/navigation'
import { isAgent, isEditorOrAdmin } from '@/access/roles'
import { PitchCollector, type RosterSlot } from '@/components/dataEngine/PitchCollector'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { getTierLimits } from '@/lib/dataEngine/tiers'

export const dynamic = 'force-dynamic'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

async function loadTeamRoster(payload: any, teamId: unknown, side: 'home' | 'away', sportKind: string): Promise<RosterSlot[]> {
  if (!teamId) return []
  const res = await payload.find({
    collection: 'squad-players',
    where: { team: { equals: teamId } },
    sort: 'shirtNumber',
    limit: 50,
    depth: 0,
    overrideAccess: true,
  })
  const limit = sportKind === 'rugby' ? 15 : 11
  return (res.docs as any[]).map((p, idx) => ({
    slotId: `${side}-sq-${p.id}`,
    squadPlayerId: p.id,
    name: p.name,
    shirtNumber: p.shirtNumber ?? idx + 1,
    position: p.position ?? null,
    isStarter: idx < limit,
  }))
}

export default async function CollectMatchPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const user: any = await getCurrentUser()
  if (!user) redirect(`/login?next=${encodeURIComponent(`/collect/${id}`)}`)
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
  const [homeRoster, awayRoster, ledgerRes] = await Promise.all([
    Array.isArray(am.homeRoster) && am.homeRoster.length
      ? Promise.resolve(am.homeRoster)
      : loadTeamRoster(payload, idOf(am.homeTeam), 'home', sportKind),
    Array.isArray(am.awayRoster) && am.awayRoster.length
      ? Promise.resolve(am.awayRoster)
      : loadTeamRoster(payload, idOf(am.awayTeam), 'away', sportKind),
    payload.find({
      collection: 'match-event-ledger',
      where: { agentMatch: { equals: am.id } },
      sort: 'minute',
      limit: 5000,
      pagination: false,
      depth: 0,
      overrideAccess: true,
    }),
  ])

  const initialLedger = (ledgerRes.docs as any[]).map((d) => ({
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
    ledgerStatus: d.ledgerStatus,
    linkedEventUuid: d.linkedEventUuid,
    revokesEventUuid: d.revokesEventUuid,
    recordedAt: d.recordedAt,
  }))

  return (
    <div className="mx-auto max-w-5xl px-3 py-6">
      <PitchCollector
        initialMatch={{
          id: String(am.id),
          label: am.label || `${am.homeName} v ${am.awayName}`,
          sportKind,
          homeName: am.homeName,
          awayName: am.awayName,
          status: am.status || 'scheduled',
          currentMinute: Number(am.currentMinute ?? 0),
          collectionMode: am.collectionMode === 'dual-agent' ? 'dual-agent' : 'single-agent',
          liveSyncApproved: Boolean(am.liveSyncApproved),
          approvalStatus: am.approvalStatus || 'draft',
          homeRoster,
          awayRoster,
        }}
        initialLedger={initialLedger}
        canExportCsv={getTierLimits(user).canExportCsv}
      />
    </div>
  )
}