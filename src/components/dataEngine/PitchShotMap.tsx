'use client'
import type { KickSpot, ShotSpot } from '@/lib/dataEngine/compiler'
import type { EngineSportKind } from '@/lib/dataEngine/dictionary'
import { DEFAULT_XG, maxMatchMinutes, scalePitchY } from '@/lib/dataEngine/pitchGeometry'
import { TacticalPitchSvg } from './TacticalPitchSvg'

export function PitchShotMap({
  sportKind,
  shots,
  kicks,
  homeName,
  awayName,
  takeaway,
  onSelectEvent,
}: {
  sportKind: EngineSportKind
  shots: ShotSpot[]
  kicks: KickSpot[]
  homeName: string
  awayName: string
  takeaway?: string
  onSelectEvent?: (eventUuid: string) => void
}) {
  const safeShots = Array.isArray(shots) ? shots : []
  const safeKicks = Array.isArray(kicks) ? kicks : []
  const maxMin = maxMatchMinutes(sportKind)

  // Build cumulative xG / scoring momentum step series
  const homeSteps: { min: number; val: number; isScore: boolean; uuid: string; label: string }[] = [
    { min: 0, val: 0, isScore: false, uuid: 'start-h', label: '0\'' },
  ]
  const awaySteps: { min: number; val: number; isScore: boolean; uuid: string; label: string }[] = [
    { min: 0, val: 0, isScore: false, uuid: 'start-a', label: '0\'' },
  ]

  let hAcc = 0
  let aAcc = 0
  if (sportKind === 'football') {
    const sorted = [...safeShots].sort((a, b) => a.minute - b.minute)
    for (const s of sorted) {
      const xg = s.xgValue ?? DEFAULT_XG
      if (s.teamSide === 'home') {
        hAcc = Number((hAcc + xg).toFixed(3))
        homeSteps.push({
          min: s.minute,
          val: hAcc,
          isScore: s.outcome === 'goal',
          uuid: s.eventUuid,
          label: `${s.minute}' ${s.playerName} (${xg.toFixed(2)} xG)`,
        })
      } else {
        aAcc = Number((aAcc + xg).toFixed(3))
        awaySteps.push({
          min: s.minute,
          val: aAcc,
          isScore: s.outcome === 'goal',
          uuid: s.eventUuid,
          label: `${s.minute}' ${s.playerName} (${xg.toFixed(2)} xG)`,
        })
      }
    }
  } else {
    const sorted = [...safeKicks].sort((a, b) => a.minute - b.minute)
    for (const k of sorted) {
      const pts = k.made ? (k.eventType === 'conversion' ? 2 : 3) : 0
      if (k.teamSide === 'home') {
        hAcc += pts
        homeSteps.push({
          min: k.minute,
          val: hAcc,
          isScore: k.made,
          uuid: k.eventUuid,
          label: `${k.minute}' ${k.playerName} (${k.eventType})`,
        })
      } else {
        aAcc += pts
        awaySteps.push({
          min: k.minute,
          val: aAcc,
          isScore: k.made,
          uuid: k.eventUuid,
          label: `${k.minute}' ${k.playerName} (${k.eventType})`,
        })
      }
    }
  }
  homeSteps.push({ min: maxMin, val: hAcc, isScore: false, uuid: 'end-h', label: `${maxMin}'` })
  awaySteps.push({ min: maxMin, val: aAcc, isScore: false, uuid: 'end-a', label: `${maxMin}'` })

  const maxY = Math.max(1, hAcc, aAcc)
  const buildStepPolyline = (pts: typeof homeSteps) => {
    const coords: string[] = []
    for (let i = 0; i < pts.length; i++) {
      const x = 6 + (Math.min(maxMin, pts[i].min) / maxMin) * 90
      const y = 54 - (pts[i].val / maxY) * 44
      if (i > 0) {
        const prevY = 54 - (pts[i - 1].val / maxY) * 44
        coords.push(`${x.toFixed(1)},${prevY.toFixed(1)}`)
      }
      coords.push(`${x.toFixed(1)},${y.toFixed(1)}`)
    }
    return coords.join(' ')
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* 1. Spatial Shot / Kick Map */}
      <div className="space-y-2 rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-white">
        <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
          {sportKind === 'rugby' ? 'Every Goal Kick Map' : 'Every Shot (xG Scaled)'}
        </p>
        <TacticalPitchSvg sportKind={sportKind}>
          {sportKind === 'football'
            ? safeShots.map((s) => {
                const r = Math.max(1.4, Math.min(4.2, 1.3 + (s.xgValue ?? DEFAULT_XG) * 5))
                const isHome = s.teamSide === 'home'
                const color = isHome ? '#34d399' : '#fbbf24'
                return (
                  <circle
                    key={s.eventUuid}
                    cx={s.x}
                    cy={scalePitchY(s.y)}
                    r={r}
                    fill={s.outcome === 'goal' ? color : 'transparent'}
                    stroke={color}
                    strokeWidth="0.7"
                    onClick={() => onSelectEvent?.(s.eventUuid)}
                    className={onSelectEvent ? 'cursor-pointer' : undefined}
                  >
                    <title>{`${s.minute}' ${s.playerName} (${s.outcome}, ${(s.xgValue ?? DEFAULT_XG).toFixed(2)} xG)`}</title>
                  </circle>
                )
              })
            : safeKicks.map((k) => {
                const color = k.teamSide === 'home' ? '#34d399' : '#fbbf24'
                return (
                  <circle
                    key={k.eventUuid}
                    cx={k.x}
                    cy={scalePitchY(k.y)}
                    r={k.made ? 2.6 : 1.8}
                    fill={k.made ? color : 'transparent'}
                    stroke={color}
                    strokeWidth="0.7"
                    onClick={() => onSelectEvent?.(k.eventUuid)}
                    className={onSelectEvent ? 'cursor-pointer' : undefined}
                  >
                    <title>{`${k.minute}' ${k.playerName} (${k.eventType} ${k.made ? 'Made' : 'Missed'})`}</title>
                  </circle>
                )
              })}
        </TacticalPitchSvg>
        <p className="font-mono text-[10px] uppercase tracking-widest text-white/60">
          Mint = {homeName} · Amber = {awayName} · Filled = Scored/Made
        </p>
      </div>

      {/* 2. Cumulative xG / Points Step Chart */}
      <div className="space-y-2 rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-white">
        <div className="flex items-center justify-between">
          <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
            {sportKind === 'rugby' ? 'Kick Points Momentum' : 'How Chances Built (Cumulative xG)'}
          </p>
          <span className="font-mono text-xs text-white/80">
            {sportKind === 'football' ? `${hAcc.toFixed(2)} - ${aAcc.toFixed(2)}` : `${hAcc} - ${aAcc}`}
          </span>
        </div>
        <svg viewBox="0 0 100 60" className="w-full rounded-sm border border-white/15 bg-[#101a14]">
          <line x1="6" y1="54" x2="96" y2="54" stroke="rgba(255,255,255,0.2)" strokeWidth="0.4" />
          <line x1="6" y1="10" x2="6" y2="54" stroke="rgba(255,255,255,0.2)" strokeWidth="0.4" />
          <polyline fill="none" stroke="#83c68e" strokeWidth="0.9" points={buildStepPolyline(homeSteps)} />
          <polyline fill="none" stroke="#fbbf24" strokeWidth="0.9" points={buildStepPolyline(awaySteps)} />
          {homeSteps
            .filter((p) => p.isScore)
            .map((p) => (
              <circle
                key={p.uuid}
                cx={6 + (Math.min(maxMin, p.min) / maxMin) * 90}
                cy={54 - (p.val / maxY) * 44}
                r="1.7"
                fill="#83c68e"
                onClick={() => onSelectEvent?.(p.uuid)}
              >
                <title>{p.label}</title>
              </circle>
            ))}
          {awaySteps
            .filter((p) => p.isScore)
            .map((p) => (
              <circle
                key={p.uuid}
                cx={6 + (Math.min(maxMin, p.min) / maxMin) * 90}
                cy={54 - (p.val / maxY) * 44}
                r="1.7"
                fill="#fbbf24"
                onClick={() => onSelectEvent?.(p.uuid)}
              >
                <title>{p.label}</title>
              </circle>
            ))}
        </svg>
        {takeaway && <p className="text-xs text-white/75">{takeaway}</p>}
      </div>
    </div>
  )
}
