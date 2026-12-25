/* eslint-disable @typescript-eslint/no-explicit-any */
import { notFound, redirect } from 'next/navigation'
import { isAgent } from '@/access/roles'
import { DualJoinClient } from '@/components/dataEngine/DualJoinClient'
import { PitchCollector, type RosterSlot } from '@/components/dataEngine/PitchCollector'
import { ClientErrorBoundary } from '@/components/ClientErrorBoundary'
import { getPayloadClient } from '@/lib/articles'
import { getDataEngineUser } from '@/lib/auth'
import { signDualJoinToken, verifyDualJoinToken } from '@/lib/dataEngine/dualJoin'
import { canAccessAgentMatch } from '@/lib/dataEngine/scope'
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
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ join?: string }>
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams])
  const joinToken = typeof sp.join === 'string' ? sp.join.trim() : ''
  const payload = await getPayloadClient()
  const user: any = await getDataEngineUser(payload)
  if (!user) {
    const nextPath = joinToken ? `/agent/${id}?join=${encodeURIComponent(joinToken)}` : `/agent/${id}`
    redirect(`/login?next=${encodeURIComponent(nextPath)}`)
  }
  const am: any = await payload
    .findByID({
      collection: 'agent-matches',
      id: /^\d+$/.test(id) ? Number(id) : id,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  if (!am) notFound()

  const allowed = isAgent(user) ? await canAccessAgentMatch(payload, user, am) : false
  if (!allowed) {
    const verified = joinToken ? verifyDualJoinToken(joinToken, am.id) : null
    if (verified && am.collectionMode === 'dual-agent') {
      return (
        <DualJoinClient
          matchId={String(am.id)}
          matchLabel={am.label || `${am.homeName} v ${am.awayName}`}
          side={verified.side}
          token={joinToken}
        />
      )
    }
    if (!isAgent(user)) redirect('/agent')
    notFound()
  }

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
    <div className="mx-auto w-full max-w-[1600px] px-3 py-4 xl:px-5">
      <ClientErrorBoundary workspace="pitch-collector" fallbackTitle="Match tagger hit a snag">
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
          currentUserId={String(user.id)}
          dualJoinPath={
            am.collectionMode === 'dual-agent'
              ? `/agent/${am.id}?join=${encodeURIComponent(signDualJoinToken(am.id, 'away'))}`
              : null
          }
        />
      </ClientErrorBoundary>
    </div>
  )
}