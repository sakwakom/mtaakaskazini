'use client'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { generateMatchInsights } from '@/lib/dataEngine/insights'
import { FilmTimelineBar } from './FilmTimelineBar'
import { PitchShotMap } from './PitchShotMap'
import { PitchVectorMap } from './PitchVectorMap'
import { PitchZoneGrid } from './PitchZoneGrid'
import { TacticalPitchSvg } from './TacticalPitchSvg'
import type {
  CompiledMatchResult,
  HalfSplitMetrics,
  LedgerRow,
  PlayerStatRow,
  ZoneCounts,
} from '@/lib/dataEngine/compiler'
import { scalePitchY } from '@/lib/dataEngine/pitchGeometry'

const pct = (num: number, den: number) => (den > 0 ? `${Math.round((num / den) * 100)}%` : '-')

function CompareBarRow({ label, home, away }: { label: string; home: number; away: number }) {
  const total = Math.max(1, home + away)
  const hPct = home + away === 0 ? 50 : Math.round((home / total) * 100)
  return (
    <div className="grid grid-cols-[56px_1fr_56px] items-center gap-3 py-1.5 text-xs">
      <span className="text-right font-mono font-bold tabular-nums">{home}</span>
      <div>
        <div className="mb-1 text-center font-mono text-[10px] uppercase tracking-widest text-white/60">
          {label}
        </div>
        <div className="flex h-2.5 w-full overflow-hidden rounded-sm bg-white/10">
          <div className="bg-emerald-600" style={{ width: `${hPct}%` }} />
          <div className="bg-accent" style={{ width: `${100 - hPct}%` }} />
        </div>
      </div>
      <span className="font-mono font-bold tabular-nums text-accent">{away}</span>
    </div>
  )
}

function HalfRow({
  label,
  h1,
  h2,
  a1,
  a2,
  fmt = (n: number, _d?: number) => String(n),
  den = (_m: HalfSplitMetrics) => 0,
  pick,
}: {
  label: string
  h1: HalfSplitMetrics
  h2: HalfSplitMetrics
  a1: HalfSplitMetrics
  a2: HalfSplitMetrics
  pick: (m: HalfSplitMetrics) => number
  den?: (m: HalfSplitMetrics) => number
  fmt?: (n: number, d?: number) => string
}) {
  const ht = pick(h1) + pick(h2)
  const htd = den(h1) + den(h2)
  const at = pick(a1) + pick(a2)
  const atd = den(a1) + den(a2)
  return (
    <tr className="border-t border-rule text-sm">
      <td className="py-2 pr-3 font-medium">{label}</td>
      <td className="px-2 py-2 text-right font-mono tabular-nums">{fmt(pick(h1), den(h1))}</td>
      <td className="px-2 py-2 text-right font-mono tabular-nums">{fmt(pick(h2), den(h2))}</td>
      <td className="px-2 py-2 text-right font-mono font-bold tabular-nums">{fmt(ht, htd)}</td>
      <td className="px-2 py-2 text-right font-mono font-bold tabular-nums text-accent">
        {fmt(at, atd)}
      </td>
      <td className="px-2 py-2 text-right font-mono tabular-nums">{fmt(pick(a1), den(a1))}</td>
      <td className="pl-2 py-2 text-right font-mono tabular-nums">{fmt(pick(a2), den(a2))}</td>
    </tr>
  )
}

function ZoneSummary({ title, z }: { title: string; z: ZoneCounts }) {
  const fTotal = z.flanks.left + z.flanks.center + z.flanks.right
  const tTotal = z.thirds.own + z.thirds.middle + z.thirds.final
  return (
    <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-3 text-white">
      <p className="mb-2 font-mono text-xs uppercase tracking-widest text-[#83c68e]">{title}</p>
      <div className="grid grid-cols-3 gap-1.5 text-center font-mono text-xs tabular-nums">
        <div className="rounded-sm border border-white/15 bg-[#101a14] p-1.5">
          <div className="font-mono text-[9px] uppercase tracking-widest text-white/60">Left</div>
          <div className="font-bold">
            {z.flanks.left} ({pct(z.flanks.left, fTotal)})
          </div>
        </div>
        <div className="rounded-sm border border-white/15 bg-[#101a14] p-1.5">
          <div className="font-mono text-[9px] uppercase tracking-widest text-white/60">Center</div>
          <div className="font-bold">
            {z.flanks.center} ({pct(z.flanks.center, fTotal)})
          </div>
        </div>
        <div className="rounded-sm border border-white/15 bg-[#101a14] p-1.5">
          <div className="font-mono text-[9px] uppercase tracking-widest text-white/60">Right</div>
          <div className="font-bold">
            {z.flanks.right} ({pct(z.flanks.right, fTotal)})
          </div>
        </div>
        <div className="rounded-sm border border-white/15 bg-[#101a14] p-1.5">
          <div className="font-mono text-[9px] uppercase tracking-widest text-white/60">
            Own 3rd
          </div>
          <div className="font-bold">
            {z.thirds.own} ({pct(z.thirds.own, tTotal)})
          </div>
        </div>
        <div className="rounded-sm border border-white/15 bg-[#101a14] p-1.5">
          <div className="font-mono text-[9px] uppercase tracking-widest text-white/60">
            Mid 3rd
          </div>
          <div className="font-bold">
            {z.thirds.middle} ({pct(z.thirds.middle, tTotal)})
          </div>
        </div>
        <div className="rounded-sm border border-white/15 bg-[#101a14] p-1.5">
          <div className="font-mono text-[9px] uppercase tracking-widest text-white/60">
            Final 3rd
          </div>
          <div className="font-bold">
            {z.thirds.final} ({pct(z.thirds.final, tTotal)})
          </div>
        </div>
      </div>
    </div>
  )
}

function Top5Box({
  title,
  players,
  pick,
}: {
  title: string
  players: PlayerStatRow[]
  pick: (p: PlayerStatRow) => number
}) {
  const top = players
    .map((p) => ({ name: p.playerName, val: pick(p) }))
    .filter((x) => x.val > 0)
    .sort((a, b) => b.val - a.val)
    .slice(0, 5)
  return (
    <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-3 text-white">
      <p className="mb-2 border-b border-white/15 pb-1 font-mono text-xs uppercase tracking-widest text-[#83c68e]">
        {title}
      </p>
      {!top.length ? (
        <p className="text-xs text-white/50">No data</p>
      ) : (
        <ol className="space-y-1 text-xs">
          {top.map((r, idx) => (
            <li key={`${r.name}-${idx}`} className="flex justify-between gap-2">
              <span className="truncate">
                <span className="mr-1.5 font-mono text-white/50">{idx + 1}.</span>
                {r.name}
              </span>
              <span className="font-mono font-bold tabular-nums">{r.val}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

function MapBreakdown({ title, map }: { title: string; map: Record<string, number> }) {
  const entries = Object.entries(map)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
  return (
    <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-3 text-white">
      <p className="mb-2 font-mono text-xs uppercase tracking-widest text-[#83c68e]">{title}</p>
      {!entries.length ? (
        <p className="text-xs text-white/50">None recorded</p>
      ) : (
        <ul className="space-y-1 text-xs">
          {entries.map(([k, v]) => (
            <li
              key={k}
              className="flex justify-between border-t border-rule pt-1 first:border-t-0 first:pt-0"
            >
              <span className="capitalize">{k.replace(/-/g, ' ')}</span>
              <span className="font-mono font-bold tabular-nums">{v}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function MatchReportView({
  matchId,
  homeName,
  awayName,
  kickoff,
  status,
  compiled,
  events = [],
  canExportCsv,
  canExportPdf,
  anonymizeMinorsPublic = false,
}: {
  matchId: string
  homeName: string
  awayName: string
  kickoff: string
  status: string
  compiled: CompiledMatchResult
  events?: LedgerRow[]
  canExportCsv: boolean
  canExportPdf: boolean
  anonymizeMinorsPublic?: boolean
}) {
  const router = useRouter()
  const [hidePlayerNames, setHidePlayerNames] = useState(anonymizeMinorsPublic)
  const [expandedFigure, setExpandedFigure] = useState<'shots' | 'passes' | 'zones' | 'events' | null>(null)
  useEffect(() => { setHidePlayerNames(anonymizeMinorsPublic) }, [anonymizeMinorsPublic])
  useEffect(() => {
    if (!expandedFigure) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setExpandedFigure(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [expandedFigure])
  const insights = useMemo(() => {
    try {
      return generateMatchInsights(compiled, homeName, awayName)
    } catch {
      return { passMapTakeaway: '', shotMomentumTakeaway: '', territoryTakeaway: '', disciplineOrBreakdownTakeaway: '', all: [] }
    }
  }, [compiled, homeName, awayName])
  const openClip = () => router.push(`/agent/${matchId}/film`)
  const h1 = compiled.halfSplits.home.first
  const h2 = compiled.halfSplits.home.second
  const a1 = compiled.halfSplits.away.first
  const a2 = compiled.halfSplits.away.second
  const ht = compiled.sideTotals.home
  const at = compiled.sideTotals.away

  const homePlayers = compiled.playerStats.filter((p) => p.teamSide === 'home')
  const awayPlayers = compiled.playerStats.filter((p) => p.teamSide === 'away')

  const maxBucketShots = Math.max(
    1,
    ...compiled.timeBuckets.map((b) => Math.max(b.homeShots, b.awayShots)),
  )

  const maxBucketPasses = Math.max(
    1,
    ...compiled.timeBuckets.map((b) => Math.max(b.homePassesComplete, b.awayPassesComplete)),
  )
  const maxBucketDef = Math.max(
    1,
    ...compiled.timeBuckets.map((b) => Math.max(b.homeDefActions, b.awayDefActions)),
  )
  const maxBucketChances = Math.max(
    1,
    ...compiled.timeBuckets.map((b) => Math.max(b.homeChances, b.awayChances)),
  )

  return (
    <div className="collect-page mx-auto max-w-5xl space-y-8 px-4 py-8 print:max-w-none print:p-0 print:text-black">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4 print:hidden">
        <div className="flex items-center gap-4">
          <Link
            href={`/agent/${matchId}`}
            className="font-mono text-xs uppercase tracking-widest text-[#83c68e] underline"
          >
            &larr; Pitch Collector
          </Link>
          <Link
            href={`/agent/${matchId}/film`}
            className="font-mono text-xs uppercase tracking-widest text-[#83c68e] underline"
          >
            Film Room
          </Link>
          <Link
            href="/agent/players"
            className="font-mono text-xs uppercase tracking-widest text-white/80 underline hover:text-[#83c68e]"
          >
            Player Profiles
          </Link>
          <Link
            href={`/agent/visuals?matchId=${matchId}`}
            className="rounded-sm border border-[#2a4a3a] bg-[#1a2e22] px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-[#83c68e]"
          >
            Create / Share Visual Card
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {anonymizeMinorsPublic && (
            <button
              type="button"
              onClick={() => setHidePlayerNames((v) => !v)}
              className="rounded-sm border border-[#2a4a3a] bg-[#1a2e22] px-3 py-2 font-mono text-xs uppercase tracking-widest text-white"
            >
              {hidePlayerNames ? 'Reveal Names (Coach)' : 'Anonymize Minors'}
            </button>
          )}
          {canExportPdf ? (
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-sm bg-[#83c68e] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] hover:opacity-90"
            >
              Print / Save PDF
            </button>
          ) : (
            <span className="rounded-sm border border-white/20 px-3 py-2 font-mono text-xs uppercase tracking-widest text-white/50">
              PDF export: Pro/Enterprise
            </span>
          )}
          {canExportCsv && (
            <a
              href={`/api/data-engine/matches/${matchId}/export`}
              className="rounded-sm border border-white/25 bg-[#0a0f0c] px-4 py-2 font-mono text-xs uppercase tracking-widest text-white hover:border-[#83c68e] hover:text-[#83c68e]"
            >
              Download CSV
            </a>
          )}
        </div>
      </div>

      {/* HEADER & SCORING TIMELINE */}
      <section className="space-y-6">
        <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-6 text-white print:bg-white print:text-black">
          <p className="font-mono text-xs uppercase tracking-widest text-white/60 print:text-neutral-600">
            Kaskazini Intel · Post-Match Report · {compiled.sportKind} · {status}
          </p>
          <h1 className="headline mt-1 text-4xl sm:text-5xl">
            {homeName}{' '}
            <span className="font-mono tabular-nums text-accent">
              {compiled.homeScore} - {compiled.awayScore}
            </span>{' '}
            {awayName}
          </h1>
          <p className="mt-1 font-mono text-xs tabular-nums text-white/75 print:text-neutral-600">
            {new Date(kickoff).toLocaleString('en-KE', { dateStyle: 'full', timeStyle: 'short' })} ·
            Active events: {compiled.activeEventCount}
            {compiled.possession.tracked
              ? ` · Possession: ${compiled.possession.homePossessionPct}%-${compiled.possession.awayPossessionPct}% · Territory: ${compiled.possession.homeTerritoryPct}%-${compiled.possession.awayTerritoryPct}%`
              : ''}
          </p>
        </div>

        {/* PLAIN-ENGLISH KEY TAKEAWAYS (FOR COACHES & NON-ANALYSTS) */}
        <div className="rounded-sm border border-[#83c68e]/30 bg-[#0a0f0c] p-4">
          <p className="mb-2 font-mono text-xs uppercase tracking-widest text-[#83c68e]">
            Key Match Takeaways
          </p>
          <ul className="grid gap-1.5 text-xs text-white/85 sm:grid-cols-2">
            {insights.all.map((line, i) => (
              <li key={i} className="rounded-sm border border-white/10 bg-[#101a14] px-3 py-2">
                {line}
              </li>
            ))}
          </ul>
        </div>

        {compiled.globalEvents.length > 0 && (
          <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
            <h2 className="headline mb-2 text-xl text-white">Scoring &amp; Key Timeline</h2>
            <div className="grid gap-2 text-xs sm:grid-cols-2">
              <div className="space-y-1">
                <p className="font-mono text-xs uppercase tracking-widest text-white">{homeName}</p>
                {compiled.globalEvents
                  .filter((e) => e.teamSide === 'home' && e.type !== 'sub')
                  .map((e, i) => (
                    <p key={i} className="font-mono tabular-nums">
                      {e.minute}&apos; · {e.type} — {e.playerName || 'Team'}
                    </p>
                  ))}
              </div>
              <div className="space-y-1">
                <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                  {awayName}
                </p>
                {compiled.globalEvents
                  .filter((e) => e.teamSide === 'away' && e.type !== 'sub')
                  .map((e, i) => (
                    <p key={i} className="font-mono tabular-nums">
                      {e.minute}&apos; · {e.type} — {e.playerName || 'Team'}
                    </p>
                  ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {compiled.sportKind === 'football' ? (
        <>
          {/* FOOTBALL: 1H/2H DYNAMICS + 15-MIN BUCKETS */}
          <section className="space-y-6">
            <div className="overflow-x-auto rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
              <h2 className="headline mb-3 text-2xl text-white">
                Match Dynamics (1st Half / 2nd Half / Total)
              </h2>
              <table className="w-full text-left text-white">
                <thead>
                  <tr className="font-mono text-[10px] uppercase tracking-widest text-white/60">
                    <th className="py-2 pr-3">Metric</th>
                    <th className="px-2 py-2 text-right">{homeName} 1H</th>
                    <th className="px-2 py-2 text-right">2H</th>
                    <th className="px-2 py-2 text-right">Total</th>
                    <th className="px-2 py-2 text-right text-accent">{awayName} Total</th>
                    <th className="px-2 py-2 text-right">1H</th>
                    <th className="pl-2 py-2 text-right">2H</th>
                  </tr>
                </thead>
                <tbody>
                  <HalfRow label="Shots" h1={h1} h2={h2} a1={a1} a2={a2} pick={(m) => m.shots} />
                  <HalfRow
                    label="Shots on target"
                    h1={h1}
                    h2={h2}
                    a1={a1}
                    a2={a2}
                    pick={(m) => m.shotsOnTarget}
                  />
                  <HalfRow
                    label="Passes (acc %)"
                    h1={h1}
                    h2={h2}
                    a1={a1}
                    a2={a2}
                    pick={(m) => m.passesComplete}
                    den={(m) => m.passesTotal}
                    fmt={(n, d = 0) => (d > 0 ? `${n}/${d} (${pct(n, d)})` : '0')}
                  />
                  <HalfRow
                    label="Duels / Tackles (won %)"
                    h1={h1}
                    h2={h2}
                    a1={a1}
                    a2={a2}
                    pick={(m) => m.duelsWon}
                    den={(m) => m.duelsTotal}
                    fmt={(n, d = 0) => (d > 0 ? `${n}/${d} (${pct(n, d)})` : '0')}
                  />
                  <HalfRow
                    label="Ball recoveries"
                    h1={h1}
                    h2={h2}
                    a1={a1}
                    a2={a2}
                    pick={(m) => m.recoveries}
                  />
                  <HalfRow
                    label="Ball losses"
                    h1={h1}
                    h2={h2}
                    a1={a1}
                    a2={a2}
                    pick={(m) => m.losses}
                  />
                  <HalfRow
                    label="Fouls committed"
                    h1={h1}
                    h2={h2}
                    a1={a1}
                    a2={a2}
                    pick={(m) => m.fouls}
                  />
                </tbody>
              </table>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
                <h3 className="headline mb-1 text-xl text-white">15-Min Shot Momentum</h3>
                <p className="mb-3 font-mono text-xs uppercase tracking-widest text-white/60">
                  {homeName} (green) vs {awayName} (mint)
                </p>
                <div className="grid grid-cols-6 gap-2 pt-2">
                  {compiled.timeBuckets.map((b) => (
                    <div key={b.bucket} className="flex flex-col items-center gap-1">
                      <div className="flex h-28 w-full items-end justify-center gap-1 border-b border-rule pb-1">
                        <div
                          className="w-3 rounded-t-sm bg-emerald-600"
                          style={{
                            height: `${b.homeShots === 0 ? 0 : Math.max(4, (b.homeShots / maxBucketShots) * 100)}%`,
                          }}
                        />
                        <div
                          className="w-3 rounded-t-sm bg-accent"
                          style={{
                            height: `${b.awayShots === 0 ? 0 : Math.max(4, (b.awayShots / maxBucketShots) * 100)}%`,
                          }}
                        />
                      </div>
                      <span className="font-mono text-[10px] tabular-nums">{b.bucket}</span>
                      <span className="font-mono text-[10px] font-bold tabular-nums">
                        {b.homeShots}-{b.awayShots}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
                <h3 className="headline mb-1 text-xl text-white">Team Stats Summary</h3>
                <div className="divide-y divide-rule text-xs">
                  {[
                    [
                      'Expected Goals (xG)',
                      (ht.xgTotal ?? 0).toFixed(2),
                      (at.xgTotal ?? 0).toFixed(2),
                    ],
                    [
                      'Shots In-Box / Out-Box',
                      `${ht.shotsInBox ?? 0} / ${ht.shotsOutBox ?? 0}`,
                      `${at.shotsInBox ?? 0} / ${at.shotsOutBox ?? 0}`,
                    ],
                    [
                      'Chances Created (Set-Piece)',
                      `${ht.chancesCreated ?? 0} (${ht.setPieceChances ?? 0})`,
                      `${at.chancesCreated ?? 0} (${at.setPieceChances ?? 0})`,
                    ],
                    [
                      'Progressive / Long / Through',
                      `${ht.progPassesComplete ?? 0} · ${ht.longPassesComplete ?? 0} · ${ht.throughBallsComplete ?? 0}`,
                      `${at.progPassesComplete ?? 0} · ${at.longPassesComplete ?? 0} · ${at.throughBallsComplete ?? 0}`,
                    ],
                    [
                      'PPDA (Pressing Intensity)',
                      ((at.passesTotal ?? 0) / Math.max(1, (ht.tacklesWon ?? 0) + (ht.interceptions ?? 0))).toFixed(1),
                      ((ht.passesTotal ?? 0) / Math.max(1, (at.tacklesWon ?? 0) + (at.interceptions ?? 0))).toFixed(1),
                    ],
                    [
                      'Cross Left / Right (Comp.)',
                      `${ht.crossesLeftComplete ?? 0}/${ht.crossesLeftTotal ?? 0} · ${ht.crossesRightComplete ?? 0}/${ht.crossesRightTotal ?? 0}`,
                      `${at.crossesLeftComplete ?? 0}/${at.crossesLeftTotal ?? 0} · ${at.crossesRightComplete ?? 0}/${at.crossesRightTotal ?? 0}`,
                    ],
                    [
                      'Box Touches / Carries',
                      `${ht.boxTouches ?? 0} / ${ht.boxCarries ?? 0}`,
                      `${at.boxTouches ?? 0} / ${at.boxCarries ?? 0}`,
                    ],
                    [
                      'Interceptions (Own / Opp)',
                      `${ht.interceptionsOwnHalf ?? 0} / ${ht.interceptionsOppHalf ?? 0}`,
                      `${at.interceptionsOwnHalf ?? 0} / ${at.interceptionsOppHalf ?? 0}`,
                    ],
                    [
                      'Clearances / Blocks',
                      `${ht.clearances ?? 0} / ${ht.blocks ?? 0}`,
                      `${at.clearances ?? 0} / ${at.blocks ?? 0}`,
                    ],
                    [
                      'Throw-ins / Corners',
                      `${ht.throwIns ?? 0} / ${ht.corners ?? 0}`,
                      `${at.throwIns ?? 0} / ${at.corners ?? 0}`,
                    ],
                    [
                      'GK Dist. / Run-outs / Saves',
                      `${ht.gkDistributionComplete ?? 0}/${ht.gkDistributionTotal ?? 0} · ${ht.gkRunOutsSuccessful ?? 0} · ${ht.saves ?? 0}`,
                      `${at.gkDistributionComplete ?? 0}/${at.gkDistributionTotal ?? 0} · ${at.gkRunOutsSuccessful ?? 0} · ${at.saves ?? 0}`,
                    ],
                  ].map(([lbl, hv, av]) => (
                    <div
                      key={lbl}
                      className="grid grid-cols-[1fr_70px_70px] py-1.5 font-mono tabular-nums"
                    >
                      <span className="font-sans">{lbl}</span>
                      <span className="text-right font-bold">{hv}</span>
                      <span className="text-right font-bold text-accent">{av}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* TISINI 15-MIN CHANCES, DEFENSIVE ACTIONS & COMPLETE PASSES */}
          <section className="grid gap-4 md:grid-cols-3">
            {[
              {
                title: '15-Min Chances',
                max: maxBucketChances,
                pickH: (b: any) => b.homeChances,
                pickA: (b: any) => b.awayChances,
              },
              {
                title: '15-Min Defensive Actions',
                max: maxBucketDef,
                pickH: (b: any) => b.homeDefActions,
                pickA: (b: any) => b.awayDefActions,
              },
              {
                title: '15-Min Complete Passes',
                max: maxBucketPasses,
                pickH: (b: any) => b.homePassesComplete,
                pickA: (b: any) => b.awayPassesComplete,
              },
            ].map((series) => (
              <div
                key={series.title}
                className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4"
              >
                <p className="mb-2 font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                  {series.title}
                </p>
                <div className="grid grid-cols-6 gap-1.5">
                  {compiled.timeBuckets.map((b) => (
                    <div key={b.bucket} className="flex flex-col items-center gap-1">
                      <div className="flex h-20 w-full items-end justify-center gap-0.5 border-b border-white/15 pb-1">
                        <div
                          className="w-2.5 rounded-t-sm bg-emerald-600"
                          style={{
                            height: `${Math.max(4, (series.pickH(b) / series.max) * 100)}%`,
                          }}
                        />
                        <div
                          className="w-2.5 rounded-t-sm bg-[#83c68e]"
                          style={{
                            height: `${Math.max(4, (series.pickA(b) / series.max) * 100)}%`,
                          }}
                        />
                      </div>
                      <span className="font-mono text-[9px] text-white/60">{b.bucket}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </section>

          {/* FOOTBALL PAGE 2: PITCH SVG VISUALS & ZONES */}
          <section className="space-y-4 break-before-page">
            <h2 className="headline text-3xl text-white">
              Spatial Pitch Maps, xG Momentum &amp; Zones
            </h2>
            <PitchShotMap
              sportKind="football"
              shots={compiled.shotMap}
              kicks={[]}
              homeName={homeName}
              awayName={awayName}
              takeaway={insights.shotMomentumTakeaway}
              onSelectEvent={openClip}
            />
            <div className="grid gap-4 md:grid-cols-2">
              <PitchVectorMap
                sportKind="football"
                vectors={compiled.passMap}
                homeName={homeName}
                awayName={awayName}
                takeaway={insights.passMapTakeaway}
                onSelectEvent={openClip}
              />
              <PitchZoneGrid
                sportKind="football"
                title={`${homeName} Territory (Where Played)`}
                zones={compiled.zones.home.attacks}
                heatGrid={compiled.heatGrid?.home}
                takeaway={insights.territoryTakeaway}
              />
            </div>
            <div className="space-y-3 rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                  Event Map ({compiled.eventMap?.length ?? 0} Located Actions) · Mint = {homeName} · Amber = {awayName}
                </p>
                <div className="flex gap-1.5">
                  {(['shots', 'passes', 'zones', 'events'] as const).map((fig) => (
                    <button
                      key={fig}
                      type="button"
                      onClick={() => setExpandedFigure(fig)}
                      className="rounded-sm border border-[#2a4a3a] bg-[#1a2e22] px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-white"
                    >
                      Open {fig}
                    </button>
                  ))}
                </div>
              </div>
              <TacticalPitchSvg sportKind="football">
                {(compiled.eventMap ?? []).map((ev) => (
                  <circle
                    key={ev.eventUuid}
                    cx={ev.x}
                    cy={(ev.y / 100) * 64}
                    r="1.15"
                    fill={ev.teamSide === 'home' ? '#83c68e' : '#fbbf24'}
                    fillOpacity="0.82"
                  >
                    <title>{`${ev.minute}' ${ev.playerName} (${ev.eventType})`}</title>
                  </circle>
                ))}
              </TacticalPitchSvg>
              <FilmTimelineBar sportKind="football" events={events} homeName={homeName} awayName={awayName} onSelectEvent={openClip} />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-white">
                <p className="mb-2 font-mono text-xs uppercase tracking-widest text-white/75">
                  Shots ({compiled.shotMap.length}) · Gold = Goal · Emerald = {homeName} · Blue ={' '}
                  {awayName}
                </p>
                <svg
                  viewBox="0 0 100 66"
                  className="w-full rounded-sm border border-white/40 bg-[#013b07]"
                >
                  <line
                    x1="50"
                    y1="0"
                    x2="50"
                    y2="66"
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="0.6"
                  />
                  <circle
                    cx="50"
                    cy="33"
                    r="9"
                    fill="none"
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="0.6"
                  />
                  <rect
                    x="0"
                    y="13"
                    width="16"
                    height="40"
                    fill="none"
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="0.6"
                  />
                  <rect
                    x="84"
                    y="13"
                    width="16"
                    height="40"
                    fill="none"
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="0.6"
                  />
                  {compiled.shotMap.map((s) => {
                    const cx = s.teamSide === 'home' ? s.x : 100 - s.x
                    const cy = (s.y / 100) * 66
                    const fill =
                      s.outcome === 'goal'
                        ? '#facc15'
                        : s.teamSide === 'home'
                          ? '#10b981'
                          : '#0a7cff'
                    return (
                      <circle
                        key={s.eventUuid}
                        cx={cx}
                        cy={cy}
                        r={s.outcome === 'goal' ? 2.4 : 1.7}
                        fill={fill}
                        stroke="#fff"
                        strokeWidth="0.5"
                      >
                        <title>{`${s.minute}' ${s.playerName} (${s.outcome})`}</title>
                      </circle>
                    )
                  })}
                </svg>
              </div>
              <div className="grid gap-3">
                <ZoneSummary
                  title={`${homeName} · Attacks by Zone`}
                  z={compiled.zones.home.attacks}
                />
                <ZoneSummary
                  title={`${awayName} · Attacks by Zone`}
                  z={compiled.zones.away.attacks}
                />
                <ZoneSummary
                  title={`${homeName} · Recoveries by Zone`}
                  z={compiled.zones.home.recoveries}
                />
                <ZoneSummary
                  title={`${awayName} · Recoveries by Zone`}
                  z={compiled.zones.away.recoveries}
                />
              </div>
            </div>
          </section>
        </>
      ) : (
        <>
          {/* RUGBY: OPTA ATTACKING, DEFENCE, DISCIPLINE & SET PIECES */}
          <section className="grid gap-4 md:grid-cols-2">
            <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
              <div className="mb-2 flex justify-between border-b border-white/15 pb-2">
                <span className="font-mono text-xs uppercase tracking-widest text-white">
                  {homeName}
                </span>
                <span className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                  Attacking
                </span>
                <span className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                  {awayName}
                </span>
              </div>
              <CompareBarRow label="Tries" home={compiled.homeTries} away={compiled.awayTries} />
              <CompareBarRow label="Carries" home={ht.carries ?? 0} away={at.carries ?? 0} />
              <CompareBarRow
                label="Tackle Breaks"
                home={ht.tackleBreaks ?? 0}
                away={at.tackleBreaks ?? 0}
              />
              <CompareBarRow
                label="Line Breaks"
                home={ht.lineBreaks ?? 0}
                away={at.lineBreaks ?? 0}
              />
              <CompareBarRow
                label="Total Passes"
                home={ht.passesTotal ?? 0}
                away={at.passesTotal ?? 0}
              />
              <CompareBarRow label="Bad Passes" home={ht.badPasses ?? 0} away={at.badPasses ?? 0} />
              <CompareBarRow label="Offloads" home={ht.offloads ?? 0} away={at.offloads ?? 0} />
              <CompareBarRow
                label="Kicks from Hand (50-22)"
                home={ht.kicksFromHand ?? 0}
                away={at.kicksFromHand ?? 0}
              />
              <CompareBarRow
                label="Kick Possessions Won"
                home={ht.kickPossessionsWon ?? 0}
                away={at.kickPossessionsWon ?? 0}
              />
              <CompareBarRow
                label="22m Entries"
                home={ht.entries22 ?? 0}
                away={at.entries22 ?? 0}
              />
              <CompareBarRow label="Rucks Won" home={ht.rucksWon ?? 0} away={at.rucksWon ?? 0} />
              <CompareBarRow label="Rucks Lost" home={ht.rucksLost ?? 0} away={at.rucksLost ?? 0} />
              <CompareBarRow
                label="Try / Break Assists"
                home={ht.rugbyAssists ?? 0}
                away={at.rugbyAssists ?? 0}
              />
              <CompareBarRow
                label="Penalty Gains"
                home={ht.penaltyGains ?? 0}
                away={at.penaltyGains ?? 0}
              />
              <CompareBarRow
                label="Kick Receptions Won"
                home={ht.kickReceptionsWon ?? 0}
                away={at.kickReceptionsWon ?? 0}
              />
              <CompareBarRow
                label="Advantages Gained"
                home={ht.advantagesGained ?? 0}
                away={at.advantagesGained ?? 0}
              />
            </div>

            <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
              <div className="mb-2 flex justify-between border-b border-white/15 pb-2">
                <span className="font-mono text-xs uppercase tracking-widest text-white">
                  {homeName}
                </span>
                <span className="kicker">Defence · Discipline · Set Piece</span>
                <span className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                  {awayName}
                </span>
              </div>
              <CompareBarRow
                label="Tackles Made"
                home={ht.tacklesWon ?? 0}
                away={at.tacklesWon ?? 0}
              />
              <CompareBarRow
                label="Tackles Missed"
                home={ht.tacklesMissed ?? 0}
                away={at.tacklesMissed ?? 0}
              />
              <CompareBarRow
                label="Dominant Tackles"
                home={ht.dominantTackles ?? 0}
                away={at.dominantTackles ?? 0}
              />
              <CompareBarRow
                label="Turnover Tackles"
                home={ht.turnoverTackles ?? 0}
                away={at.turnoverTackles ?? 0}
              />
              <CompareBarRow
                label="Turnovers Won"
                home={ht.turnoversWon ?? 0}
                away={at.turnoversWon ?? 0}
              />
              <CompareBarRow
                label="Turnovers Conceded"
                home={ht.turnoversConceded ?? 0}
                away={at.turnoversConceded ?? 0}
              />
              <CompareBarRow
                label="Penalties Conceded"
                home={ht.penaltiesConceded ?? 0}
                away={at.penaltiesConceded ?? 0}
              />
              <CompareBarRow
                label="Free Kicks Conceded"
                home={ht.freeKicksConceded ?? 0}
                away={at.freeKicksConceded ?? 0}
              />
              <CompareBarRow
                label="Own Lineouts Won"
                home={compiled.rugby.home.lineoutOutcomes.ownWon}
                away={compiled.rugby.away.lineoutOutcomes.ownWon}
              />
              <CompareBarRow
                label="Own Lineouts Lost"
                home={compiled.rugby.home.lineoutOutcomes.ownLost}
                away={compiled.rugby.away.lineoutOutcomes.ownLost}
              />
              <CompareBarRow
                label="Lineout Steals"
                home={compiled.rugby.home.lineoutOutcomes.steals}
                away={compiled.rugby.away.lineoutOutcomes.steals}
              />
              <CompareBarRow
                label="Scrums Won"
                home={compiled.rugby.home.scrumOutcomes.won}
                away={compiled.rugby.away.scrumOutcomes.won}
              />
              <CompareBarRow
                label="Scrums Collapsed / Lost"
                home={
                  compiled.rugby.home.scrumOutcomes.lost +
                  compiled.rugby.home.scrumOutcomes.collapsed
                }
                away={
                  compiled.rugby.away.scrumOutcomes.lost +
                  compiled.rugby.away.scrumOutcomes.collapsed
                }
              />
              <CompareBarRow label="Held Up" home={ht.heldUp ?? 0} away={at.heldUp ?? 0} />
              <CompareBarRow
                label="Charge Downs Won"
                home={ht.chargeDownsWon ?? 0}
                away={at.chargeDownsWon ?? 0}
              />
              <CompareBarRow
                label="Step Outs (Touch)"
                home={ht.stepOuts ?? 0}
                away={at.stepOuts ?? 0}
              />
              <CompareBarRow
                label="Lineout Throws Accurate"
                home={ht.lineoutThrowsAccurate ?? 0}
                away={at.lineoutThrowsAccurate ?? 0}
              />
              <CompareBarRow
                label="Lineout Jumps Won"
                home={ht.lineoutJumpsWon ?? 0}
                away={at.lineoutJumpsWon ?? 0}
              />
              <CompareBarRow
                label="Restart Receptions Won"
                home={ht.restartReceptionsWon ?? 0}
                away={at.restartReceptionsWon ?? 0}
              />
              <CompareBarRow
                label="Restart Retrievals Won"
                home={ht.restartRetrievalsWon ?? 0}
                away={at.restartRetrievalsWon ?? 0}
              />
              <CompareBarRow
                label="Rucks < 3s (Fast)"
                home={compiled.rugby.home.ruckSpeed.under3s}
                away={compiled.rugby.away.ruckSpeed.under3s}
              />
              <CompareBarRow
                label="Rucks > 3s (Slow)"
                home={compiled.rugby.home.ruckSpeed.over3s}
                away={compiled.rugby.away.ruckSpeed.over3s}
              />
              <CompareBarRow
                label="Tightheads Won"
                home={compiled.rugby.home.tightheads}
                away={compiled.rugby.away.tightheads}
              />
              <CompareBarRow
                label="Knock-Ons / Lost in Tackle"
                home={compiled.rugby.home.knockOns + compiled.rugby.home.lostInTackle}
                away={compiled.rugby.away.knockOns + compiled.rugby.away.lostInTackle}
              />
              <CompareBarRow
                label="Assist Tackles"
                home={compiled.rugby.home.assistTackles}
                away={compiled.rugby.away.assistTackles}
              />
              <CompareBarRow
                label="No. 8 Pick-Ups"
                home={compiled.rugby.home.no8Pickups}
                away={compiled.rugby.away.no8Pickups}
              />
              <CompareBarRow
                label="Base Passes Complete"
                home={compiled.rugby.home.basePasses.complete}
                away={compiled.rugby.away.basePasses.complete}
              />
              <CompareBarRow
                label="Goalable Penalties Not Taken"
                home={compiled.rugby.home.goalableNotTaken}
                away={compiled.rugby.away.goalableNotTaken}
              />
              <CompareBarRow
                label="Scores Against"
                home={ht.scoresAgainst ?? 0}
                away={at.scoresAgainst ?? 0}
              />
            </div>
          </section>

          <section className="space-y-4">
            <PitchShotMap
              sportKind="rugby"
              shots={[]}
              kicks={compiled.kickMap}
              homeName={homeName}
              awayName={awayName}
              takeaway={insights.shotMomentumTakeaway}
              onSelectEvent={openClip}
            />
          </section>

          {/* RUGBY PAGE 2: GOAL KICKING MAP & BREAKDOWNS */}
          <section className="space-y-4 break-before-page">
            <h2 className="headline text-3xl text-white">
              Goal Kicking, Try Origins, Pass Units &amp; Discipline
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-white">
                <p className="mb-2 font-mono text-xs uppercase tracking-widest text-white/75">
                  Goal Kicking Map ({compiled.kickMap.length}) · Gold = Made · Red = Missed
                </p>
                <div className="mb-2 flex justify-end">
                  <button type="button" onClick={() => setExpandedFigure('shots')} className="rounded-sm border border-[#2a4a3a] bg-[#1a2e22] px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-white">Open Rugby Pitch</button>
                </div>
                <TacticalPitchSvg sportKind="rugby">
                  {compiled.kickMap.map((k) => {
                    const cx = k.teamSide === 'home' ? k.x : 100 - k.x
                    const cy = scalePitchY(k.y)
                    return (
                      <circle
                        key={k.eventUuid}
                        cx={cx}
                        cy={cy}
                        r={2.2}
                        fill={k.made ? '#facc15' : '#ef4444'}
                        stroke="#fff"
                        strokeWidth="0.5"
                      >
                        <title>{`${k.minute}' ${k.playerName} (${k.eventType})`}</title>
                      </circle>
                    )
                  })}
                </TacticalPitchSvg>
                {compiled.kickMap.length > 0 && (
                  <div className="mt-3 space-y-1 text-xs">
                    {compiled.kickMap.map((k) => (
                      <div key={k.eventUuid} className="flex justify-between font-mono">
                        <span>
                          {k.minute}&apos; {k.playerName} ({k.eventType})
                        </span>
                        <span>{k.made ? `Made (${k.scoreAfter})` : 'Missed'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <MapBreakdown
                  title={`${homeName} · Try Sources`}
                  map={compiled.rugby.home.trySources}
                />
                <MapBreakdown
                  title={`${awayName} · Try Sources`}
                  map={compiled.rugby.away.trySources}
                />
                <MapBreakdown
                  title={`${homeName} · Try Origin`}
                  map={compiled.rugby.home.tryOrigins}
                />
                <MapBreakdown
                  title={`${awayName} · Try Origin`}
                  map={compiled.rugby.away.tryOrigins}
                />
                <MapBreakdown
                  title={`${homeName} · Try Scorers (Unit)`}
                  map={compiled.rugby.home.tryUnits}
                />
                <MapBreakdown
                  title={`${awayName} · Try Scorers (Unit)`}
                  map={compiled.rugby.away.tryUnits}
                />
                <MapBreakdown
                  title={`${homeName} · Penalties by Facet`}
                  map={compiled.rugby.home.penaltyByFacet}
                />
                <MapBreakdown
                  title={`${awayName} · Penalties by Facet`}
                  map={compiled.rugby.away.penaltyByFacet}
                />
                <MapBreakdown
                  title={`${homeName} · Penalty Options`}
                  map={compiled.rugby.home.penaltyOptions}
                />
                <MapBreakdown
                  title={`${awayName} · Penalty Options`}
                  map={compiled.rugby.away.penaltyOptions}
                />
                <MapBreakdown
                  title={`${homeName} · Turnovers Conceded`}
                  map={compiled.rugby.home.turnoversConceded}
                />
                <MapBreakdown
                  title={`${awayName} · Turnovers Conceded`}
                  map={compiled.rugby.away.turnoversConceded}
                />
                <MapBreakdown
                  title={`${homeName} · Pass Units`}
                  map={compiled.rugby.home.passUnits}
                />
                <MapBreakdown
                  title={`${awayName} · Pass Units`}
                  map={compiled.rugby.away.passUnits}
                />
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <Top5Box title="Top Carries" players={compiled.playerStats} pick={(p) => p.carries} />
              <Top5Box
                title="Top Tackles Made"
                players={compiled.playerStats}
                pick={(p) => p.tacklesWon}
              />
              <Top5Box
                title="Top Points"
                players={compiled.playerStats}
                pick={(p) => p.rugbyPoints}
              />
            </div>
          </section>
        </>
      )}

      {/* PAGE 3: PLAYER BOXSCORE + SUBSTITUTIONS */}
      <section className="space-y-6 break-before-page">
        <h2 className="headline text-3xl">Player Boxscore</h2>
        {[
          { title: homeName, list: homePlayers },
          { title: awayName, list: awayPlayers },
        ].map((grp) => (
          <div
            key={grp.title}
            className="overflow-x-auto rounded-sm border border-white/15 bg-[#0a0f0c] p-4"
          >
            <h3 className="headline mb-3 text-2xl text-white">{grp.title}</h3>
            {!grp.list.length ? (
              <p className="text-sm text-white/60">No player events recorded.</p>
            ) : (
              <table className="w-full text-left text-white">
                <thead>
                  <tr className="bg-white/[0.04] font-mono text-[10px] uppercase tracking-widest text-white/60">
                    <th className="p-2">Player</th>
                    <th className="p-2 text-right">MP</th>
                    {compiled.sportKind === 'football' ? (
                      <>
                        <th className="p-2 text-right">Rtg</th>
                        <th className="p-2 text-right">G</th>
                        <th className="p-2 text-right">A</th>
                        <th className="p-2 text-right">Sh/OT</th>
                        <th className="p-2 text-right">Pass</th>
                        <th className="p-2 text-right">Ch</th>
                        <th className="p-2 text-right">Drb</th>
                        <th className="p-2 text-right">Tck</th>
                        <th className="p-2 text-right">Int</th>
                        <th className="p-2 text-right">Clr</th>
                        <th className="p-2 text-right">Rec</th>
                      </>
                    ) : (
                      <>
                        <th className="p-2 text-right">Pts</th>
                        <th className="p-2 text-right">P/80</th>
                        <th className="p-2 text-right">T</th>
                        <th className="p-2 text-right">C</th>
                        <th className="p-2 text-right">P</th>
                        <th className="p-2 text-right">DG</th>
                        <th className="p-2 text-right">Car</th>
                        <th className="p-2 text-right">Tck</th>
                        <th className="p-2 text-right">Off</th>
                        <th className="p-2 text-right">Kck</th>
                      </>
                    )}
                    <th className="p-2 text-right">YC/RC</th>
                  </tr>
                </thead>
                <tbody>
                  {grp.list.map((p) => (
                    <tr key={p.key} className="border-t border-rule text-xs">
                      <td className="p-2 font-semibold">
                        {hidePlayerNames ? (
                          <span className="text-white/75">
                            {p.shirtNumber ? `Player #${p.shirtNumber}` : 'Youth Player'}
                          </span>
                        ) : (
                          <Link
                            href={`/agent/players?name=${encodeURIComponent(p.playerName)}`}
                            className="text-accent hover:underline"
                          >
                            {p.shirtNumber ? `#${p.shirtNumber} ` : ''}
                            {p.playerName}
                          </Link>
                        )}
                      </td>
                      <td className="p-2 text-right font-mono tabular-nums">
                        {p.minutesPlayed}&apos;
                      </td>
                      {compiled.sportKind === 'football' ? (
                        <>
                          <td className="p-2 text-right font-mono font-bold tabular-nums">
                            {p.rating.toFixed(1)}
                          </td>
                          <td className="p-2 text-right font-mono tabular-nums">{p.goals}</td>
                          <td className="p-2 text-right font-mono tabular-nums">{p.assists}</td>
                          <td className="p-2 text-right font-mono tabular-nums">
                            {p.shotsTotal}/{p.shotsOnTarget}
                          </td>
                          <td className="p-2 text-right font-mono tabular-nums">
                            {p.passesComplete}/{p.passesTotal}
                          </td>
                          <td className="p-2 text-right font-mono tabular-nums">
                            {p.chancesCreated}
                          </td>
                          <td className="p-2 text-right font-mono tabular-nums">
                            {p.dribblesWon}/{p.dribblesTotal}
                          </td>
                          <td className="p-2 text-right font-mono tabular-nums">
                            {p.tacklesWon}/{p.tacklesTotal}
                          </td>
                          <td className="p-2 text-right font-mono tabular-nums">
                            {p.interceptions}
                          </td>
                          <td className="p-2 text-right font-mono tabular-nums">{p.clearances}</td>
                          <td className="p-2 text-right font-mono tabular-nums">{p.recoveries}</td>
                        </>
                      ) : (
                        <>
                          <td className="p-2 text-right font-mono font-bold tabular-nums">
                            {p.rugbyPoints}
                          </td>
                          <td className="p-2 text-right font-mono tabular-nums">
                            {p.pointsPer80.toFixed(1)}
                          </td>
                          <td className="p-2 text-right font-mono tabular-nums">{p.tries}</td>
                          <td className="p-2 text-right font-mono tabular-nums">
                            {p.conversionsMade}
                          </td>
                          <td className="p-2 text-right font-mono tabular-nums">
                            {p.penaltiesMade}
                          </td>
                          <td className="p-2 text-right font-mono tabular-nums">
                            {p.dropGoalsMade}
                          </td>
                          <td className="p-2 text-right font-mono tabular-nums">{p.carries}</td>
                          <td className="p-2 text-right font-mono tabular-nums">
                            {p.tacklesWon}/{p.tacklesTotal}
                          </td>
                          <td className="p-2 text-right font-mono tabular-nums">{p.offloads}</td>
                          <td className="p-2 text-right font-mono tabular-nums">
                            {p.kicksFromHand}
                          </td>
                        </>
                      )}
                      <td className="p-2 text-right font-mono tabular-nums">
                        {p.yellowCards}/{p.redCards}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ))}

        {compiled.substitutions.length > 0 && (
          <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
            <h3 className="headline mb-2 text-xl text-white">Substitutions (Players On / Off)</h3>
            <div className="grid gap-2 text-xs sm:grid-cols-2">
              {compiled.substitutions.map((s, idx) => (
                <div
                  key={idx}
                  className="flex justify-between border-t border-rule pt-1.5 font-mono"
                >
                  <span>
                    {s.teamSide.toUpperCase()} · ON: <strong>{s.playerOn}</strong> / OFF:{' '}
                    {s.playerOff}
                  </span>
                  <span>{s.minute}&apos;</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {expandedFigure && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Expanded Figure ${expandedFigure}`}
          onClick={() => setExpandedFigure(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 print:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-4xl space-y-4 overflow-y-auto rounded-sm border border-white/20 bg-[#0a0f0c] p-5 text-white"
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <h3 className="headline text-2xl text-white">Expanded Figure: {expandedFigure.toUpperCase()}</h3>
              <div className="flex gap-2">
                <Link href={`/agent/visuals?matchId=${matchId}`} className="rounded-sm bg-[#83c68e] px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14]">
                  Export 1080×1350 PNG
                </Link>
                <button type="button" onClick={() => setExpandedFigure(null)} className="rounded-sm border border-white/25 px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-white">
                  Close
                </button>
              </div>
            </div>
            {expandedFigure === 'shots' && (
              <PitchShotMap sportKind={compiled.sportKind} shots={compiled.shotMap} kicks={compiled.kickMap} homeName={homeName} awayName={awayName} takeaway={insights.shotMomentumTakeaway} onSelectEvent={openClip} />
            )}
            {expandedFigure === 'passes' && (
              <PitchVectorMap sportKind={compiled.sportKind} vectors={compiled.passMap} homeName={homeName} awayName={awayName} takeaway={insights.passMapTakeaway} onSelectEvent={openClip} />
            )}
            {expandedFigure === 'zones' && (
              <PitchZoneGrid sportKind={compiled.sportKind} title={`${homeName} Territory Grid`} zones={compiled.zones.home.attacks} heatGrid={compiled.heatGrid?.home} takeaway={insights.territoryTakeaway} />
            )}
            {expandedFigure === 'events' && (
              <TacticalPitchSvg sportKind={compiled.sportKind}>
                {(compiled.eventMap ?? []).map((ev) => (
                  <circle key={ev.eventUuid} cx={ev.x} cy={(ev.y / 100) * 64} r="1.25" fill={ev.teamSide === 'home' ? '#83c68e' : '#fbbf24'}>
                    <title>{`${ev.minute}' ${ev.playerName} (${ev.eventType})`}</title>
                  </circle>
                ))}
              </TacticalPitchSvg>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
