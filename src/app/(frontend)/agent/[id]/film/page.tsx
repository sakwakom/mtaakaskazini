/* eslint-disable @typescript-eslint/no-explicit-any */
import { notFound, redirect } from 'next/navigation'
import { isAgent } from '@/access/roles'
import { FilmRoom, type ExtendedLedgerRow, type VideoSegment } from '@/components/dataEngine/FilmRoom'
import { ClientErrorBoundary } from '@/components/ClientErrorBoundary'
import type { RosterSlot } from '@/components/dataEngine/PitchCollector'
import { getPayloadClient } from '@/lib/articles'
import { getDataEngineUser } from '@/lib/auth'
import { hasFeatureAccess } from '@/lib/dataEngine/rbacFbac'
import { canAccessAgentMatch } from '@/lib/dataEngine/scope'

export const dynamic = 'force-dynamic'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

async function loadTeamRosterFallback(
  payload: any,
  teamId: string | number | null | undefined,
  side: 'home' | 'away',
): Promise<RosterSlot[]> {
  if (!teamId) return []
  const luRes = await payload
    .find({
      collection: 'lineups',
      where: { team: { equals: teamId } },
      sort: '-createdAt',
      limit: 1,
      depth: 1,
      overrideAccess: true,
    })
    .catch(() => null)
  const lu: any = luRes?.docs?.[0]
  if (!lu) return []

  const slots: RosterSlot[] = []
  const pushPlayer = (raw: any, pos: string, isStarter: boolean) => {
    const p = typeof raw === 'object' ? raw : null
    if (!p) return
    slots.push({
      slotId: `${side}-${p.id}`,
      squadPlayerId: p.id,
      name: p.name || 'Player',
      shirtNumber: p.shirtNumber ?? null,
      position: pos,
      isStarter,
    })
  }
  if (lu.goalkeeper) pushPlayer(lu.goalkeeper, 'GK', true)
  for (const p of lu.starters || []) pushPlayer(p, 'MID', true)
  for (const p of lu.rugbyBacks || []) pushPlayer(p, 'BACK', true)
  for (const s of lu.subs || []) pushPlayer(s?.player ?? s, 'SUB', false)
  return slots
}

export default async function AgentMatchFilmPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const payload = await getPayloadClient()
  const user: any = await getDataEngineUser(payload)
  if (!user) redirect(`/login?next=${encodeURIComponent(`/agent/${id}/film`)}`)
  if (!isAgent(user) || !hasFeatureAccess(user, 'video.local_film_room')) {
    redirect('/agent')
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

  const allowed = await canAccessAgentMatch(payload, user, am)
  if (!allowed) notFound()

  const ledgerRes = await payload.find({
    collection: 'match-event-ledger',
    where: { agentMatch: { equals: am.id } },
    sort: 'minute',
    limit: 5000,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })

  const homeRoster: RosterSlot[] =
    Array.isArray(am.homeRoster) && am.homeRoster.length
      ? am.homeRoster
      : await loadTeamRosterFallback(payload, idOf(am.homeTeam), 'home')

  const awayRoster: RosterSlot[] =
    Array.isArray(am.awayRoster) && am.awayRoster.length
      ? am.awayRoster
      : await loadTeamRosterFallback(payload, idOf(am.awayTeam), 'away')

  const initialLedger: ExtendedLedgerRow[] = (ledgerRes.docs as any[]).map((d) => ({
    eventUuid: d.eventUuid,
    sportKind: d.sportKind || am.sportKind || 'football',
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
    bbox: d.bbox,
    confidence: d.confidence,
    ledgerStatus: d.ledgerStatus,
    linkedEventUuid: d.linkedEventUuid,
    revokesEventUuid: d.revokesEventUuid,
    supersedesEventUuid: d.supersedesEventUuid,
    note: d.note,
    recordedAt: d.recordedAt,
  }))

  const videoSegments: VideoSegment[] = Array.isArray(am.videoSegments) ? am.videoSegments : []

  return (
    <div className="min-h-screen bg-[#101a14] pb-12">
      <ClientErrorBoundary workspace="film-room" fallbackTitle="Film room hit a snag">
        <FilmRoom
          initialMatch={{
            id: String(am.id),
            label: am.label || `${am.homeName} v ${am.awayName}`,
            sportKind: am.sportKind === 'rugby' ? 'rugby' : 'football',
            homeName: am.homeName,
            awayName: am.awayName,
            status: am.status || 'scheduled',
            taggingState: am.taggingState || 'queued',
            approvalStatus: am.approvalStatus || 'draft',
            isSandbox: Boolean(am.isSandbox),
            filmUrl: am.filmUrl || '',
            filmFormation: am.filmFormation || '4-2-3-1',
            filmNotes: am.filmNotes || '',
            videoSegments,
            homeAttackDirection1H: am.homeAttackDirection1H === 'rtl' ? 'rtl' : 'ltr',
            homeRoster,
            awayRoster,
          }}
          initialLedger={initialLedger}
          currentUserId={String(user.id)}
        />
      </ClientErrorBoundary>
    </div>
  )
}
