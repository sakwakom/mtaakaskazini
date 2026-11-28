'use client'
import type { ReactNode, RefObject } from 'react'
import type { EngineSportKind } from '@/lib/dataEngine/dictionary'

export interface PitchPlayerToken {
  slotId: string
  shirtNumber?: number | string | null
  name: string
  teamSide: 'home' | 'away'
  x: number
  y: number
}

const STRIPE_COUNT = 12

export function TacticalPitchSvg({
  sportKind,
  svgRef,
  className = 'w-full rounded-sm border border-[#1f3b2c] bg-[#0b1115]',
  onPointerDown,
  onPointerUp,
  players = [],
  onSelectPlayer,
  vectorStart,
  vectorEnd,
  ballPos,
  children,
}: {
  sportKind: EngineSportKind
  svgRef?: RefObject<SVGSVGElement | null>
  className?: string
  onPointerDown?: (e: React.PointerEvent<SVGSVGElement>) => void
  onPointerUp?: (e: React.PointerEvent<SVGSVGElement>) => void
  players?: PitchPlayerToken[]
  onSelectPlayer?: (token: PitchPlayerToken) => void
  vectorStart?: { x: number; y: number } | null
  vectorEnd?: { x: number; y: number } | null
  ballPos?: { x: number; y: number } | null
  children?: ReactNode
}) {
  const stripeW = 94 / STRIPE_COUNT

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 100 64"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      className={className}
    >
      <defs>
        <filter id="ki-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="0.9" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <marker id="ki-arrow-mint" markerWidth="4.5" markerHeight="4.5" refX="3.5" refY="2.2" orient="auto">
          <path d="M0,0 L4.5,2.2 L0,4.5 Z" fill="#34d399" />
        </marker>
        <marker id="ki-arrow-amber" markerWidth="4.5" markerHeight="4.5" refX="3.5" refY="2.2" orient="auto">
          <path d="M0,0 L4.5,2.2 L0,4.5 Z" fill="#fbbf24" />
        </marker>
      </defs>

      {/* Outer dark frame */}
      <rect x="0" y="0" width="100" height="64" rx="1.5" fill="#0b1115" />

      {/* Alternating mowed-turf stripes */}
      {Array.from({ length: STRIPE_COUNT }, (_, i) => (
        <rect
          key={i}
          x={3 + i * stripeW}
          y="3"
          width={stripeW + 0.05}
          height="58"
          fill={i % 2 === 0 ? '#0b2416' : '#0e2c1b'}
        />
      ))}

      {/* Outer touchlines */}
      <rect
        x="3"
        y="3"
        width="94"
        height="58"
        fill="none"
        stroke="rgba(131, 198, 142, 0.28)"
        strokeWidth="0.45"
      />

      {/* Halfway line */}
      <line
        x1="50"
        y1="3"
        x2="50"
        y2="61"
        stroke="rgba(131, 198, 142, 0.28)"
        strokeWidth="0.45"
      />

      {sportKind === 'rugby' ? (
        <>
          <line x1="10" y1="3" x2="10" y2="61" stroke="rgba(131, 198, 142, 0.35)" strokeWidth="0.45" />
          <line x1="90" y1="3" x2="90" y2="61" stroke="rgba(131, 198, 142, 0.35)" strokeWidth="0.45" />
          <line x1="25" y1="3" x2="25" y2="61" stroke="rgba(131, 198, 142, 0.25)" strokeDasharray="1.4" strokeWidth="0.4" />
          <line x1="75" y1="3" x2="75" y2="61" stroke="rgba(131, 198, 142, 0.25)" strokeDasharray="1.4" strokeWidth="0.4" />
          <line x1="40" y1="3" x2="40" y2="61" stroke="rgba(131, 198, 142, 0.18)" strokeDasharray="1" strokeWidth="0.35" />
          <line x1="60" y1="3" x2="60" y2="61" stroke="rgba(131, 198, 142, 0.18)" strokeDasharray="1" strokeWidth="0.35" />
          <line x1="3" y1="15" x2="97" y2="15" stroke="rgba(131, 198, 142, 0.18)" strokeDasharray="1.2" strokeWidth="0.35" />
          <line x1="3" y1="49" x2="97" y2="49" stroke="rgba(131, 198, 142, 0.18)" strokeDasharray="1.2" strokeWidth="0.35" />
        </>
      ) : (
        <>
          <circle cx="50" cy="32" r="7.5" fill="none" stroke="rgba(131, 198, 142, 0.28)" strokeWidth="0.45" />
          <circle cx="50" cy="32" r="0.6" fill="rgba(131, 198, 142, 0.45)" />
          <rect x="3" y="15" width="14" height="34" fill="none" stroke="rgba(131, 198, 142, 0.28)" strokeWidth="0.45" />
          <rect x="3" y="23" width="5.5" height="18" fill="none" stroke="rgba(131, 198, 142, 0.25)" strokeWidth="0.4" />
          <circle cx="12.5" cy="32" r="0.5" fill="rgba(131, 198, 142, 0.45)" />
          <path d="M 17 26.5 A 6.5 6.5 0 0 1 17 37.5" fill="none" stroke="rgba(131, 198, 142, 0.25)" strokeWidth="0.4" />

          <rect x="83" y="15" width="14" height="34" fill="none" stroke="rgba(131, 198, 142, 0.28)" strokeWidth="0.45" />
          <rect x="91.5" y="23" width="5.5" height="18" fill="none" stroke="rgba(131, 198, 142, 0.25)" strokeWidth="0.4" />
          <circle cx="87.5" cy="32" r="0.5" fill="rgba(131, 198, 142, 0.45)" />
          <path d="M 83 26.5 A 6.5 6.5 0 0 0 83 37.5" fill="none" stroke="rgba(131, 198, 142, 0.25)" strokeWidth="0.4" />
        </>
      )}

      {/* Glowing Ball Indicator */}
      {ballPos && (
        <g filter="url(#ki-glow)">
          <circle cx={ballPos.x} cy={(ballPos.y / 100) * 64} r="2.1" fill="rgba(16, 185, 129, 0.28)" />
          <circle cx={ballPos.x} cy={(ballPos.y / 100) * 64} r="0.95" fill="#ffffff" />
        </g>
      )}

      {/* Active Vector Trajectory */}
      {vectorStart && (
        <circle
          cx={vectorStart.x}
          cy={(vectorStart.y / 100) * 64}
          r="1.5"
          fill="rgba(52, 211, 153, 0.35)"
          stroke="#34d399"
          strokeWidth="0.5"
        />
      )}
      {vectorStart && vectorEnd && (
        <line
          x1={vectorStart.x}
          y1={(vectorStart.y / 100) * 64}
          x2={vectorEnd.x}
          y2={(vectorEnd.y / 100) * 64}
          stroke="#34d399"
          strokeWidth="0.75"
          strokeDasharray="1.8 1.2"
          markerEnd="url(#ki-arrow-mint)"
        />
      )}

      {/* Numbered Glowing Player Tokens */}
      {players.map((p) => {
        const isHome = p.teamSide === 'home'
        const cx = p.x
        const cy = (p.y / 100) * 64
        return (
          <g
            key={p.slotId}
            onClick={(e) => {
              if (!onSelectPlayer) return
              e.stopPropagation()
              onSelectPlayer(p)
            }}
            className={onSelectPlayer ? 'cursor-pointer' : undefined}
          >
            <circle
              cx={cx}
              cy={cy}
              r="2.35"
              fill={isHome ? '#10b981' : '#1e293b'}
              stroke={isHome ? '#a7f3d0' : '#94a3b8'}
              strokeWidth="0.55"
              filter={isHome ? 'url(#ki-glow)' : undefined}
            />
            <text
              x={cx}
              y={cy + 0.85}
              textAnchor="middle"
              fill="#ffffff"
              fontSize="2.3"
              fontWeight="700"
              fontFamily="Space Mono, monospace"
            >
              {p.shirtNumber ?? '·'}
            </text>
            <title>{`#${p.shirtNumber ?? '-'} ${p.name}`}</title>
          </g>
        )
      })}

      {children}
    </svg>
  )
}

export function buildFormationTokens(
  sportKind: EngineSportKind,
  homeRoster: { slotId: string; name: string; shirtNumber?: number | null }[],
  awayRoster: { slotId: string; name: string; shirtNumber?: number | null }[],
): PitchPlayerToken[] {
  const fbHome = [
    [8, 50], [24, 18], [22, 39], [22, 61], [24, 82],
    [42, 28], [44, 50], [42, 72], [65, 22], [72, 50], [65, 78],
  ]
  const fbAway = [
    [92, 50], [76, 82], [78, 61], [78, 39], [76, 18],
    [58, 72], [56, 50], [58, 28], [35, 78], [28, 50], [35, 22],
  ]
  const rbCoords = (home: boolean) => {
    const out: [number, number][] = []
    for (let i = 0; i < 15; i++) {
      const col = i < 8 ? (home ? 24 : 76) : i < 12 ? (home ? 38 : 62) : (home ? 56 : 44)
      const row = 16 + ((i % 5) * 17)
      out.push([col, row])
    }
    return out
  }
  const hCoords = sportKind === 'rugby' ? rbCoords(true) : fbHome
  const aCoords = sportKind === 'rugby' ? rbCoords(false) : fbAway

  const tokens: PitchPlayerToken[] = []
  homeRoster.slice(0, hCoords.length).forEach((p, i) => {
    tokens.push({
      slotId: p.slotId,
      name: p.name,
      shirtNumber: p.shirtNumber ?? i + 1,
      teamSide: 'home',
      x: hCoords[i][0],
      y: hCoords[i][1],
    })
  })
  awayRoster.slice(0, aCoords.length).forEach((p, i) => {
    tokens.push({
      slotId: p.slotId,
      name: p.name,
      shirtNumber: p.shirtNumber ?? i + 1,
      teamSide: 'away',
      x: aCoords[i][0],
      y: aCoords[i][1],
    })
  })
  return tokens
}
