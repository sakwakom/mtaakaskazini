/* eslint-disable @typescript-eslint/no-explicit-any */
import { redirect } from 'next/navigation'
import { canAccessLabVisuals, isAgent } from '@/access/roles'
import { VisualsBuilder, type VisualPlayerAggregate } from '@/components/dataEngine/VisualsBuilder'
import { getPayloadClient } from '@/lib/articles'
import { getDataEngineUser } from '@/lib/auth'
import { resolveBrandLogoDataUri } from '@/lib/dataEngine/brandLogoDataUri'
import { compileMatchLedger, type LedgerRow } from '@/lib/dataEngine/compiler'
import { getScopedMatchesWhere } from '@/lib/dataEngine/scope'
import {
  canCommercialUserViewMinorStats,
  resolveScoutingCapabilities,
  sanitizeBrandHandle,
} from '@/lib/dataEngine/scoutingPermissions'

export const dynamic = 'force-dynamic'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export default async function AgentVisualsPage({
  searchParams,
}: {
  searchParams: Promise<{ matchId?: string }>
}) {
  const sp = await searchParams
  const focusMatchId = typeof sp.matchId === 'string' ? sp.matchId.trim() : ''
  const payload = await getPayloadClient()
  const user: any = await getDataEngineUser(payload)
  if (!user) redirect('/login?next=/agent/visuals')
  if (!canAccessLabVisuals(user)) redirect('/agent')

  const isCommercialOnly = !isAgent(user)
  const scopedWhere = isCommercialOnly
    ? { status: { in: ['published', 'final', 'completed'] } }
    : await getScopedMatchesWhere(payload, user)

  const [globalDoc, matchesRes] = await Promise.all([
    payload
      .findGlobal({ slug: 'scouting-tier-permissions' as any, overrideAccess: true })
      .catch(() => null),
    payload.find({
      collection: 'agent-matches',
      where: scopedWhere as any,
      sort: '-kickoff',
      limit: 120,
      depth: 0,
      overrideAccess: true,
    }),
  ])

  const capabilities = resolveScoutingCapabilities(user, globalDoc as any)
  const logo = capabilities.coBrandCards
    ? await resolveBrandLogoDataUri(payload, user.brandLogo)
    : { dataUri: null, logoId: null }

  const rawMatches = matchesRes.docs as any[]
  // Commercial tier NEVER bypasses underage safeguarding checks
  const allMatches = isCommercialOnly
    ? rawMatches.filter((m) => {
        if (!m?.isYouthMatch && !m?.containsMinors) return true
        return canCommercialUserViewMinorStats(user, { teamId: idOf(m.homeTeam) ?? idOf(m.awayTeam) })
      })
    : rawMatches
  const matches = focusMatchId ? allMatches.filter((m) => String(m.id) === focusMatchId) : allMatches
  const matchIds = matches.map((m) => m.id)

  const ledgerRes = matchIds.length
    ? await payload.find({
        collection: 'match-event-ledger',
        where: { agentMatch: { in: matchIds } },
        limit: 10000,
        pagination: false,
        depth: 0,
        overrideAccess: true,
      })
    : { docs: [] }

  const byMatch = new Map<string, LedgerRow[]>()
  for (const d of ledgerRes.docs as any[]) {
    const mid = String(idOf(d.agentMatch))
    const list = byMatch.get(mid) ?? []
    list.push({
      eventUuid: d.eventUuid,
      sportKind: d.sportKind || 'football',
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
    })
    byMatch.set(mid, list)
  }

  const agg = new Map<string, VisualPlayerAggregate & { ratingSum: number }>()
  for (const m of matches) {
    const rows = byMatch.get(String(m.id)) ?? []
    const sk = m.sportKind === 'rugby' ? 'rugby' : 'football'
    const compiled = compileMatchLedger(rows, sk, {
      rosters: {
        home: Array.isArray(m.homeRoster) ? m.homeRoster : [],
        away: Array.isArray(m.awayRoster) ? m.awayRoster : [],
      },
    })
    for (const p of compiled.playerStats) {
      if (p.totalActions === 0) continue
      const k = `${sk}:${p.playerName.trim().toLowerCase()}`
      const cur = agg.get(k) ?? {
        key: k,
        name: p.playerName,
        sportKind: sk,
        matches: 0,
        minutes: 0,
        ratingAvg: 0,
        ratingSum: 0,
        goals: 0,
        assists: 0,
        shotsTotal: 0,
        shotsOnTarget: 0,
        passesComplete: 0,
        passesTotal: 0,
        progPassesComplete: 0,
        chancesCreated: 0,
        dribblesWon: 0,
        tacklesWon: 0,
        tacklesTotal: 0,
        interceptions: 0,
        clearances: 0,
        recoveries: 0,
        tries: 0,
        carries: 0,
        lineBreaks: 0,
        tackleBreaks: 0,
        offloads: 0,
        rugbyPoints: 0,
        kicksFromHand: 0,
      }
      cur.matches++
      cur.minutes += p.minutesPlayed
      cur.ratingSum += p.rating
      cur.ratingAvg = Number((cur.ratingSum / cur.matches).toFixed(1))
      cur.goals += p.goals
      cur.assists += p.assists
      cur.shotsTotal += p.shotsTotal
      cur.shotsOnTarget += p.shotsOnTarget
      cur.passesComplete += p.passesComplete
      cur.passesTotal += p.passesTotal
      cur.progPassesComplete += p.progPassesComplete
      cur.chancesCreated += p.chancesCreated
      cur.dribblesWon += p.dribblesWon
      cur.tacklesWon += p.tacklesWon
      cur.tacklesTotal += p.tacklesTotal
      cur.interceptions += p.interceptions
      cur.clearances += p.clearances
      cur.recoveries += p.recoveries
      cur.tries += p.tries
      cur.carries += p.carries
      cur.lineBreaks += p.lineBreaks
      cur.tackleBreaks += p.tackleBreaks
      cur.offloads += p.offloads
      cur.rugbyPoints += p.rugbyPoints
      cur.kicksFromHand += p.kicksFromHand
      agg.set(k, cur)
    }
  }

  const matchSummaries = allMatches.map((m) => ({
    id: String(m.id),
    label: m.label || `${m.homeName} v ${m.awayName}`,
  }))
  return (
    <VisualsBuilder
      players={Array.from(agg.values())}
      matches={matchSummaries}
      activeMatchId={focusMatchId}
      capabilities={capabilities}
      branding={{
        displayName: String(user.brandDisplayName ?? '').slice(0, 60),
        handle: sanitizeBrandHandle(user.brandHandle),
        url: String(user.brandUrl ?? '').slice(0, 160),
        logoDataUri: logo.dataUri,
      }}
    />
  )
}
