/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { isAgent } from '@/access/roles'
import { getPayloadClient } from '@/lib/articles'
import { getDataEngineUser } from '@/lib/auth'
import { compileMatchLedger, type LedgerRow, type PlayerStatRow } from '@/lib/dataEngine/compiler'
import { getScopedMatchesWhere } from '@/lib/dataEngine/scope'

export const dynamic = 'force-dynamic'
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : '-')

export default async function CollectorPlayersPage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string }>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const user: any = await getDataEngineUser(payload)
  if (!user) redirect('/login?next=/agent/players')
  if (!isAgent(user)) redirect('/agent')
  const scopedWhere = await getScopedMatchesWhere(payload, user)

  const matchesRes = await payload.find({
    collection: 'agent-matches',
    where: scopedWhere as any,
    sort: '-kickoff',
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })

  const matches = matchesRes.docs as any[]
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
    })
    byMatch.set(mid, list)
  }

  type PlayerMatchLog = {
    matchId: string
    sportKind: 'football' | 'rugby'
    label: string
    score: string
    team: string
    stats: PlayerStatRow
  }

  const profiles = new Map<string, { name: string; matches: PlayerMatchLog[]; totals: PlayerStatRow }>()

  for (const m of matches) {
    const rows = byMatch.get(String(m.id)) ?? []
    if (!rows.length) continue
    const sk = m.sportKind === 'rugby' ? 'rugby' : 'football'
    const compiled = compileMatchLedger(rows, sk, {
      rosters: {
        home: Array.isArray(m.homeRoster) ? m.homeRoster : [],
        away: Array.isArray(m.awayRoster) ? m.awayRoster : [],
      },
    })
    for (const p of compiled.playerStats) {
      const k = p.playerName.trim().toLowerCase()
      const existing = profiles.get(k) ?? { name: p.playerName, matches: [], totals: { ...p, key: k } }
      if (existing.matches.length > 0) {
        const t = existing.totals
        t.minutesPlayed += p.minutesPlayed
        t.totalActions += p.totalActions
        t.successfulActions += p.successfulActions
        t.goals += p.goals
        t.assists += p.assists
        t.shotsTotal += p.shotsTotal
        t.shotsOnTarget += p.shotsOnTarget
        t.passesComplete += p.passesComplete
        t.passesTotal += p.passesTotal
        t.tacklesWon += p.tacklesWon
        t.tacklesTotal += p.tacklesTotal
        t.dribblesWon += p.dribblesWon
        t.dribblesTotal += p.dribblesTotal
        t.carries += p.carries
        t.offloads += p.offloads
        t.kicksFromHand += p.kicksFromHand
        t.tries += p.tries
        t.rugbyPoints += p.rugbyPoints
        t.recoveries += p.recoveries
        t.losses += p.losses
        t.yellowCards += p.yellowCards
        t.redCards += p.redCards
      }
      existing.matches.push({
        matchId: String(m.id),
        sportKind: sk,
        label: m.label || `${m.homeName} v ${m.awayName}`,
        score: `${compiled.homeScore}-${compiled.awayScore}`,
        team: p.teamSide === 'home' ? m.homeName : m.awayName,
        stats: p,
      })
      profiles.set(k, existing)
    }
  }

  const allProfiles = Array.from(profiles.values()).sort((a, b) => a.name.localeCompare(b.name))
  const selectedKey = sp.name ? sp.name.trim().toLowerCase() : null
  const active = selectedKey ? profiles.get(selectedKey) ?? null : null

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker">Kaskazini Data Engine</p>
          <h1 className="headline text-5xl">Player Profiles</h1>
        </div>
        <Link
          href="/agent"
          className="font-mono text-xs uppercase tracking-widest text-[#83c68e] underline"
        >
          &larr; Agent Hub
        </Link>
      </div>

      {active ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-white/15 bg-[#0a0f0c] p-6 text-white">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">Aggregated Data Engine Profile</p>
              <h2 className="headline mt-1 text-4xl text-white">{active.name}</h2>
              <p className="mt-1 font-mono text-sm tabular-nums text-white/80">
                Matches: {active.matches.length} · MP: {active.totals.minutesPlayed}&apos; · Actions: {active.totals.totalActions} ({pct(active.totals.successfulActions, active.totals.totalActions)} OK)
              </p>
            </div>
            <Link
              href="/agent/players"
              className="rounded-sm border border-white/30 px-3 py-2 font-mono text-xs uppercase tracking-widest text-white transition-colors hover:border-[#83c68e] hover:text-[#83c68e]"
            >
              All Players
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { k: 'Goals / Assists', v: `${active.totals.goals} / ${active.totals.assists}` },
              { k: 'Rugby Pts / Tries', v: `${active.totals.rugbyPoints} / ${active.totals.tries}` },
              { k: 'Passes %', v: `${active.totals.passesComplete}/${active.totals.passesTotal} (${pct(active.totals.passesComplete, active.totals.passesTotal)})` },
              { k: 'Tackles Won %', v: `${active.totals.tacklesWon}/${active.totals.tacklesTotal} (${pct(active.totals.tacklesWon, active.totals.tacklesTotal)})` },
              { k: 'Shots / On Target', v: `${active.totals.shotsTotal} / ${active.totals.shotsOnTarget}` },
              { k: 'Carries / Offloads', v: `${active.totals.carries} / ${active.totals.offloads}` },
              { k: 'Recoveries / Losses', v: `${active.totals.recoveries} / ${active.totals.losses}` },
              { k: 'Yellow / Red Cards', v: `${active.totals.yellowCards} / ${active.totals.redCards}` },
            ].map((c) => (
              <div key={c.k} className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
                <p className="font-mono text-[11px] uppercase tracking-widest text-white/60">{c.k}</p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-white">{c.v}</p>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
            <h3 className="headline mb-3 text-2xl text-white">Match-by-Match Log</h3>
            <table className="w-full text-left text-white">
              <thead>
                <tr className="bg-white/[0.04] font-mono text-[10px] uppercase tracking-widest text-white/60">
                  <th className="p-2">Match</th>
                  <th className="p-2">Team</th>
                  <th className="p-2 text-right">MP</th>
                  <th className="p-2 text-right">Score</th>
                  <th className="p-2 text-right">Act/OK</th>
                  <th className="p-2 text-right">G/T</th>
                  <th className="p-2 text-right">Pass</th>
                  <th className="p-2 text-right">Tck</th>
                </tr>
              </thead>
              <tbody>
                {active.matches.map((m) => (
                  <tr key={m.matchId} className="border-t border-rule text-xs">
                    <td className="p-2">
                      <Link href={`/agent/${m.matchId}/report`} className="font-semibold text-accent hover:underline">
                        {m.label}
                      </Link>
                    </td>
                    <td className="p-2">{m.team}</td>
                    <td className="p-2 text-right font-mono tabular-nums">{m.stats.minutesPlayed}&apos;</td>
                    <td className="p-2 text-right font-mono tabular-nums">{m.score}</td>
                    <td className="p-2 text-right font-mono tabular-nums">{m.stats.totalActions}/{m.stats.successfulActions}</td>
                    <td className="p-2 text-right font-mono tabular-nums">{m.stats.goals}/{m.stats.tries}</td>
                    <td className="p-2 text-right font-mono tabular-nums">{m.stats.passesComplete}/{m.stats.passesTotal}</td>
                    <td className="p-2 text-right font-mono tabular-nums">{m.stats.tacklesWon}/{m.stats.tacklesTotal}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
          {!allProfiles.length ? (
            <p className="text-sm text-white/60">
              Record events for named players in any match to generate player profiles automatically.
            </p>
          ) : (
            <table className="w-full text-left text-white">
              <thead>
                <tr className="bg-white/[0.04] font-mono text-[10px] uppercase tracking-widest text-white/60">
                  <th className="p-2">Player</th>
                  <th className="p-2 text-right">Matches</th>
                  <th className="p-2 text-right">MP</th>
                  <th className="p-2 text-right">Actions</th>
                  <th className="p-2 text-right">Goals/Tries</th>
                  <th className="p-2 text-right">Tackles</th>
                  <th className="p-2 text-right">Passes</th>
                </tr>
              </thead>
              <tbody>
                {allProfiles.map((pr) => (
                  <tr key={pr.name} className="border-t border-rule text-sm">
                    <td className="p-2 font-semibold">
                      <Link href={`/agent/players?name=${encodeURIComponent(pr.name)}`} className="text-accent hover:underline">
                        {pr.name}
                      </Link>
                    </td>
                    <td className="p-2 text-right font-mono tabular-nums">{pr.matches.length}</td>
                    <td className="p-2 text-right font-mono tabular-nums">{pr.totals.minutesPlayed}&apos;</td>
                    <td className="p-2 text-right font-mono tabular-nums">{pr.totals.totalActions}</td>
                    <td className="p-2 text-right font-mono tabular-nums">{pr.totals.goals}/{pr.totals.tries}</td>
                    <td className="p-2 text-right font-mono tabular-nums">{pr.totals.tacklesWon}/{pr.totals.tacklesTotal}</td>
                    <td className="p-2 text-right font-mono tabular-nums">{pr.totals.passesComplete}/{pr.totals.passesTotal}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}