/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { isAgent } from '@/access/roles'
import { getPayloadClient } from '@/lib/articles'
import { getDataEngineUser } from '@/lib/auth'
import { compileMatchLedger, type LedgerRow } from '@/lib/dataEngine/compiler'
import { getScopedMatchesWhere } from '@/lib/dataEngine/scope'

export const dynamic = 'force-dynamic'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : '-')

function mergeMap(target: Record<string, number>, src: Record<string, number>) {
  for (const [k, v] of Object.entries(src || {})) {
    target[k] = (target[k] ?? 0) + (Number(v) || 0)
  }
}

function BreakdownCard({ title, map }: { title: string; map: Record<string, number> }) {
  const entries = Object.entries(map)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
  return (
    <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-white">
      <p className="mb-2 font-mono text-xs uppercase tracking-widest text-[#83c68e]">{title}</p>
      {!entries.length ? (
        <p className="text-xs text-white/50">No events recorded yet.</p>
      ) : (
        <ul className="space-y-1.5 text-xs">
          {entries.map(([k, v]) => (
            <li
              key={k}
              className="flex justify-between border-t border-white/10 pt-1.5 first:border-t-0 first:pt-0"
            >
              <span className="capitalize text-white/85">{k.replace(/-/g, ' ')}</span>
              <span className="font-mono font-bold tabular-nums text-white">{v}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default async function CollectorAnalyticsPage() {
  const payload = await getPayloadClient()
  const user: any = await getDataEngineUser(payload)
  if (!user) redirect('/login?next=/agent/analytics')
  if (!isAgent(user)) redirect('/agent')
  const scopedWhere = await getScopedMatchesWhere(payload, user)

  const matchesRes = await payload.find({
    collection: 'agent-matches',
    where: scopedWhere as any,
    sort: '-kickoff',
    limit: 150,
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
    })
    byMatch.set(mid, list)
  }

  const fb = {
    matches: 0,
    events: 0,
    goals: 0,
    shotsTotal: 0,
    shotsOnTarget: 0,
    shotsInBox: 0,
    shotsOutBox: 0,
    passesComplete: 0,
    passesTotal: 0,
    progComplete: 0,
    progTotal: 0,
    crossesComplete: 0,
    crossesTotal: 0,
    setPieceChances: 0,
    corners: 0,
    throwIns: 0,
    recoveries: 0,
    losses: 0,
    saves: 0,
  }

  const rb = {
    matches: 0,
    events: 0,
    tries: 0,
    points: 0,
    carries: 0,
    lineBreaks: 0,
    tackleBreaks: 0,
    tacklesWon: 0,
    tacklesTotal: 0,
    lineoutsWon: 0,
    lineoutsTotal: 0,
    lineoutSteals: 0,
    lineoutThrowsAccurate: 0,
    lineoutThrowsTotal: 0,
    lineoutJumpsWon: 0,
    lineoutJumpsTotal: 0,
    scrumsWon: 0,
    scrumsTotal: 0,
    scrumsCollapsed: 0,
    restartsWon: 0,
    restartsTotal: 0,
    restartReceptionsWon: 0,
    restartRetrievalsWon: 0,
    penaltiesConceded: 0,
    penaltyGains: 0,
    heldUp: 0,
    chargeDownsWon: 0,
    stepOuts: 0,
    advantagesGained: 0,
    rugbyAssists: 0,
    turnoversWon: 0,
    turnoversConceded: 0,
    trySources: {} as Record<string, number>,
    penaltyByFacet: {} as Record<string, number>,
    penaltyOptions: {} as Record<string, number>,
  }

  for (const m of matches) {
    const rows = byMatch.get(String(m.id)) ?? []
    const sk = m.sportKind === 'rugby' ? 'rugby' : 'football'
    const compiled = compileMatchLedger(rows, sk, {
      rosters: {
        home: Array.isArray(m.homeRoster) ? m.homeRoster : [],
        away: Array.isArray(m.awayRoster) ? m.awayRoster : [],
      },
    })
    const ht = compiled.sideTotals.home
    const at = compiled.sideTotals.away
    const sum = (k: string) => (ht[k] ?? 0) + (at[k] ?? 0)

    if (sk === 'football') {
      fb.matches++
      fb.events += compiled.activeEventCount
      fb.goals += compiled.homeScore + compiled.awayScore
      fb.shotsTotal += sum('shotsTotal')
      fb.shotsOnTarget += sum('shotsOnTarget')
      fb.shotsInBox += sum('shotsInBox')
      fb.shotsOutBox += sum('shotsOutBox')
      fb.passesComplete += sum('passesComplete')
      fb.passesTotal += sum('passesTotal')
      fb.progComplete += sum('progPassesComplete')
      fb.progTotal += sum('progPassesTotal')
      fb.crossesComplete += sum('crossesComplete')
      fb.crossesTotal += sum('crossesTotal')
      fb.setPieceChances += sum('setPieceChances')
      fb.corners += sum('corners')
      fb.throwIns += sum('throwIns')
      fb.recoveries += sum('recoveries')
      fb.losses += sum('losses')
      fb.saves += sum('saves')
    } else {
      rb.matches++
      rb.events += compiled.activeEventCount
      rb.tries += compiled.homeTries + compiled.awayTries
      rb.points += compiled.homeScore + compiled.awayScore
      rb.carries += sum('carries')
      rb.lineBreaks += sum('lineBreaks')
      rb.tackleBreaks += sum('tackleBreaks')
      rb.tacklesWon += sum('tacklesWon')
      rb.tacklesTotal += sum('tacklesTotal')
      rb.lineoutsWon += sum('lineoutsWon')
      rb.lineoutsTotal += sum('lineoutsTotal')
      rb.lineoutSteals +=
        compiled.rugby.home.lineoutOutcomes.steals + compiled.rugby.away.lineoutOutcomes.steals
      rb.lineoutThrowsAccurate += sum('lineoutThrowsAccurate')
      rb.lineoutThrowsTotal += sum('lineoutThrowsTotal')
      rb.lineoutJumpsWon += sum('lineoutJumpsWon')
      rb.lineoutJumpsTotal += sum('lineoutJumpsTotal')
      rb.scrumsWon += sum('scrumsWon')
      rb.scrumsTotal += sum('scrumsTotal')
      rb.scrumsCollapsed +=
        compiled.rugby.home.scrumOutcomes.collapsed + compiled.rugby.away.scrumOutcomes.collapsed
      rb.restartsWon += sum('restartsWon')
      rb.restartsTotal += sum('restartsTotal')
      rb.restartReceptionsWon += sum('restartReceptionsWon')
      rb.restartRetrievalsWon += sum('restartRetrievalsWon')
      rb.penaltiesConceded += sum('penaltiesConceded')
      rb.penaltyGains += sum('penaltyGains')
      rb.heldUp += sum('heldUp')
      rb.chargeDownsWon += sum('chargeDownsWon')
      rb.stepOuts += sum('stepOuts')
      rb.advantagesGained += sum('advantagesGained')
      rb.rugbyAssists += sum('rugbyAssists')
      rb.turnoversWon += sum('turnoversWon')
      rb.turnoversConceded += sum('turnoversConceded')
      mergeMap(rb.trySources, compiled.rugby.home.trySources)
      mergeMap(rb.trySources, compiled.rugby.away.trySources)
      mergeMap(rb.penaltyByFacet, compiled.rugby.home.penaltyByFacet)
      mergeMap(rb.penaltyByFacet, compiled.rugby.away.penaltyByFacet)
      mergeMap(rb.penaltyOptions, compiled.rugby.home.penaltyOptions)
      mergeMap(rb.penaltyOptions, compiled.rugby.away.penaltyOptions)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker">Kaskazini Data Engine</p>
          <h1 className="headline text-5xl text-white">Season &amp; Set-Piece Analytics</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/agent"
            className="rounded-sm border border-white/25 bg-[#0a0f0c] px-3 py-2 font-mono text-xs uppercase tracking-widest text-white hover:border-[#83c68e] hover:text-[#83c68e]"
          >
            &larr; Agent Hub
          </Link>
          <Link
            href="/agent/players"
            className="rounded-sm bg-[#83c68e] px-3 py-2 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] hover:opacity-90"
          >
            Player Profiles
          </Link>
        </div>
      </div>

      {/* OVERVIEW STRIP */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { k: 'Scoped Matches', v: String(matches.length) },
          { k: 'Football Matches', v: String(fb.matches) },
          { k: 'Rugby Matches', v: String(rb.matches) },
          { k: 'Active Ledger Events', v: String(fb.events + rb.events) },
        ].map((card) => (
          <div key={card.k} className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
            <p className="font-mono text-[11px] uppercase tracking-widest text-white/60">{card.k}</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">{card.v}</p>
          </div>
        ))}
      </div>

      {/* FOOTBALL AGGREGATES */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-white/15 pb-2">
          <h2 className="headline text-3xl text-white">Football Season Totals</h2>
          <span className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
            {fb.matches} match(es)
          </span>
        </div>
        {fb.matches === 0 ? (
          <p className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-sm text-white/60">
            No Football matches in your scope yet.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { k: 'Goals Logged', v: String(fb.goals) },
              { k: 'Shots (On Target)', v: `${fb.shotsTotal} (${fb.shotsOnTarget})` },
              { k: 'In-Box / Out-Box', v: `${fb.shotsInBox} / ${fb.shotsOutBox}` },
              { k: 'Pass Accuracy', v: `${fb.passesComplete}/${fb.passesTotal} (${pct(fb.passesComplete, fb.passesTotal)})` },
              { k: 'Prog. Passes', v: `${fb.progComplete}/${fb.progTotal}` },
              { k: 'Crosses Complete', v: `${fb.crossesComplete}/${fb.crossesTotal}` },
              { k: 'Set-Piece Chances', v: String(fb.setPieceChances) },
              { k: 'Corners / Throw-ins', v: `${fb.corners} / ${fb.throwIns}` },
              { k: 'Recoveries / Losses', v: `${fb.recoveries} / ${fb.losses}` },
              { k: 'GK Saves', v: String(fb.saves) },
            ].map((item) => (
              <div key={item.k} className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
                <p className="font-mono text-[11px] uppercase tracking-widest text-white/60">{item.k}</p>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-white">{item.v}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* RUGBY SET-PIECE & EXTENDED METRICS */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-white/15 pb-2">
          <h2 className="headline text-3xl text-white">Rugby Set-Piece &amp; Match Totals</h2>
          <span className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
            {rb.matches} match(es)
          </span>
        </div>
        {rb.matches === 0 ? (
          <p className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-sm text-white/60">
            No Rugby matches in your scope yet.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { k: 'Points / Tries', v: `${rb.points} / ${rb.tries}` },
                { k: 'Own Lineouts Won', v: `${rb.lineoutsWon}/${rb.lineoutsTotal} (${pct(rb.lineoutsWon, rb.lineoutsTotal)})` },
                { k: 'Lineout Steals', v: String(rb.lineoutSteals) },
                { k: 'Lineout Throws Acc.', v: `${rb.lineoutThrowsAccurate}/${rb.lineoutThrowsTotal}` },
                { k: 'Lineout Jumps Won', v: `${rb.lineoutJumpsWon}/${rb.lineoutJumpsTotal}` },
                { k: 'Scrums Won (Coll.)', v: `${rb.scrumsWon}/${rb.scrumsTotal} (${rb.scrumsCollapsed})` },
                { k: 'Restarts Won (Rec/Ret)', v: `${rb.restartsWon}/${rb.restartsTotal} (${rb.restartReceptionsWon}/${rb.restartRetrievalsWon})` },
                { k: 'Tackles Won %', v: `${rb.tacklesWon}/${rb.tacklesTotal} (${pct(rb.tacklesWon, rb.tacklesTotal)})` },
                { k: 'Carries / Line Breaks', v: `${rb.carries} / ${rb.lineBreaks}` },
                { k: 'Try / Break Assists', v: String(rb.rugbyAssists) },
                { k: 'Penalty Gains / Adv.', v: `${rb.penaltyGains} / ${rb.advantagesGained}` },
                { k: 'Held Up / Charge Down', v: `${rb.heldUp} / ${rb.chargeDownsWon}` },
                { k: 'Step Outs / Pen. Conc.', v: `${rb.stepOuts} / ${rb.penaltiesConceded}` },
                { k: 'Turnovers Won / Lost', v: `${rb.turnoversWon} / ${rb.turnoversConceded}` },
              ].map((item) => (
                <div key={item.k} className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
                  <p className="font-mono text-[11px] uppercase tracking-widest text-white/60">{item.k}</p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums text-white">{item.v}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <BreakdownCard title="Try Sources" map={rb.trySources} />
              <BreakdownCard title="Penalties by Facet" map={rb.penaltyByFacet} />
              <BreakdownCard title="Penalty Options" map={rb.penaltyOptions} />
            </div>
          </>
        )}
      </section>
    </div>
  )
}
