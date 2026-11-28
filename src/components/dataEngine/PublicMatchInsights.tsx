/* eslint-disable @typescript-eslint/no-explicit-any */
import type { KickSpot, ShotSpot, TimeBucketCounts } from '@/lib/dataEngine/compiler'

export function PublicMatchInsights({
  homeName,
  awayName,
  stats,
}: {
  homeName: string
  awayName: string
  stats: any
}) {
  if (!stats) return null
  const buckets: TimeBucketCounts[] = Array.isArray(stats.timeBuckets) ? stats.timeBuckets : []
  const shotMap: ShotSpot[] = Array.isArray(stats.shotMap) ? stats.shotMap : []
  const kickMap: KickSpot[] = Array.isArray(stats.kickMap) ? stats.kickMap : []
  const hideMinors = Boolean(stats.anonymizeMinorsPublic)
  const poss = stats.possession
  const players: any[] = hideMinors ? [] : Array.isArray(stats.playerStats) ? stats.playerStats : []
  const maxShots = Math.max(1, ...buckets.map((b) => Math.max(b.homeShots, b.awayShots)))

  const topPerformers = players
    .filter((p) => (p.totalActions ?? 0) > 0)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || (b.totalActions ?? 0) - (a.totalActions ?? 0))
    .slice(0, 6)

  return (
    <div className="mt-8 space-y-6 border-t border-white/15 pt-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">Kaskazini Data Engine</p>
        <h3 className="headline text-2xl text-white">Advanced Match Insights</h3>
      </div>

      {poss?.tracked && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
            <div className="flex justify-between font-mono text-sm font-bold tabular-nums">
              <span>{poss.homePossessionPct}%</span>
              <span className="font-mono text-xs uppercase tracking-widest text-white/60">Possession</span>
              <span className="text-[#83c68e]">{poss.awayPossessionPct}%</span>
            </div>
            <div className="mt-2 flex h-2.5 overflow-hidden rounded-sm bg-white/10">
              <div className="bg-emerald-600" style={{ width: `${poss.homePossessionPct}%` }} />
              <div className="bg-[#83c68e]" style={{ width: `${poss.awayPossessionPct}%` }} />
            </div>
          </div>
          <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
            <div className="flex justify-between font-mono text-sm font-bold tabular-nums">
              <span>{poss.homeTerritoryPct}%</span>
              <span className="font-mono text-xs uppercase tracking-widest text-white/60">Territory</span>
              <span className="text-[#83c68e]">{poss.awayTerritoryPct}%</span>
            </div>
            <div className="mt-2 flex h-2.5 overflow-hidden rounded-sm bg-white/10">
              <div className="bg-emerald-600" style={{ width: `${poss.homeTerritoryPct}%` }} />
              <div className="bg-[#83c68e]" style={{ width: `${poss.awayTerritoryPct}%` }} />
            </div>
          </div>
        </div>
      )}

      {stats.sportKind !== 'rugby' && buckets.length > 0 && buckets.some((b) => b.homeShots + b.awayShots > 0) && (
        <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
          <p className="mb-3 font-mono text-xs uppercase tracking-widest text-[#83c68e]">15-Min Shot Momentum ({homeName} vs {awayName})</p>
          <div className="grid grid-cols-6 gap-2">
            {buckets.map((b) => (
              <div key={b.bucket} className="flex flex-col items-center gap-1">
                <div className="flex h-24 w-full items-end justify-center gap-1 border-b border-rule pb-1">
                  <div
                    className="w-3 rounded-t-sm bg-emerald-600"
                    style={{ height: `${Math.max(4, (b.homeShots / maxShots) * 100)}%` }}
                  />
                  <div
                    className="w-3 rounded-t-sm bg-accent"
                    style={{ height: `${Math.max(4, (b.awayShots / maxShots) * 100)}%` }}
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
      )}

      {shotMap.length > 0 && (
        <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-white">
          <p className="mb-2 font-mono text-xs uppercase tracking-widest text-white/75">
            Shot Map ({shotMap.length}) · Gold = Goal · Emerald = {homeName} · Blue = {awayName}
          </p>
          <svg viewBox="0 0 100 66" className="w-full max-w-lg rounded-sm border border-white/40 bg-[#013b07]">
            <line x1="50" y1="0" x2="50" y2="66" stroke="rgba(255,255,255,0.35)" strokeWidth="0.6" />
            <circle cx="50" cy="33" r="9" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="0.6" />
            <rect x="0" y="13" width="16" height="40" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="0.6" />
            <rect x="84" y="13" width="16" height="40" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="0.6" />
            {shotMap.map((s) => {
              const cx = s.teamSide === 'home' ? s.x : 100 - s.x
              const cy = (s.y / 100) * 66
              const fill = s.outcome === 'goal' ? '#facc15' : s.teamSide === 'home' ? '#10b981' : '#0a7cff'
              return (
                <circle key={s.eventUuid} cx={cx} cy={cy} r={s.outcome === 'goal' ? 2.4 : 1.7} fill={fill} stroke="#fff" strokeWidth="0.5">
                  <title>{`${s.minute}' ${hideMinors ? (s.teamSide === 'home' ? homeName : awayName) : s.playerName} (${s.outcome})`}</title>
                </circle>
              )
            })}
          </svg>
        </div>
      )}

      {kickMap.length > 0 && (
        <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-white">
          <p className="mb-2 font-mono text-xs uppercase tracking-widest text-white/75">
            Goal Kicking Map ({kickMap.length}) · Gold = Made · Red = Missed
          </p>
          <svg viewBox="0 0 100 66" className="w-full max-w-lg rounded-sm border border-white/40 bg-[#013b07]">
            <line x1="50" y1="0" x2="50" y2="66" stroke="rgba(255,255,255,0.4)" strokeWidth="0.6" />
            <line x1="78" y1="0" x2="78" y2="66" stroke="rgba(255,255,255,0.4)" strokeDasharray="2 2" strokeWidth="0.5" />
            <line x1="22" y1="0" x2="22" y2="66" stroke="rgba(255,255,255,0.4)" strokeDasharray="2 2" strokeWidth="0.5" />
            {kickMap.map((k) => {
              const cx = k.teamSide === 'home' ? k.x : 100 - k.x
              const cy = (k.y / 100) * 66
              return (
                <circle key={k.eventUuid} cx={cx} cy={cy} r={2.2} fill={k.made ? '#facc15' : '#ef4444'} stroke="#fff" strokeWidth="0.5">
                  <title>{`${k.minute}' ${hideMinors ? (k.teamSide === 'home' ? homeName : awayName) : k.playerName} (${k.eventType})`}</title>
                </circle>
              )
            })}
          </svg>
        </div>
      )}

      {hideMinors && (
        <p className="rounded-sm border border-white/15 bg-[#0a0f0c] p-3 font-mono text-xs uppercase tracking-widest text-white/60">
          Youth competition privacy active: individual player statistics are hidden publicly.
        </p>
      )}

      {topPerformers.length > 0 && (
        <div className="overflow-x-auto rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
          <p className="mb-2 font-mono text-xs uppercase tracking-widest text-[#83c68e]">Top Match Performers</p>
          <table className="w-full text-left text-xs text-white">
            <thead>
              <tr className="bg-white/[0.04] font-mono text-[10px] uppercase tracking-widest text-white/60">
                <th className="p-2">Player</th>
                <th className="p-2">Side</th>
                <th className="p-2 text-right">MP</th>
                <th className="p-2 text-right">Actions</th>
                <th className="p-2 text-right">Rating</th>
              </tr>
            </thead>
            <tbody>
              {topPerformers.map((p) => (
                <tr key={p.key} className="border-t border-rule">
                  <td className="p-2 font-semibold">{p.playerName}</td>
                  <td className="p-2 uppercase">{p.teamSide === 'home' ? homeName : awayName}</td>
                  <td className="p-2 text-right font-mono tabular-nums">{p.minutesPlayed}&apos;</td>
                  <td className="p-2 text-right font-mono tabular-nums">{p.totalActions}</td>
                  <td className="p-2 text-right font-mono font-bold tabular-nums text-accent">
                    {Number(p.rating ?? 6).toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}