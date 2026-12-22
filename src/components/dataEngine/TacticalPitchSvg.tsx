'use client'
import type { ReactNode, Ref } from 'react'
import type { EngineSportKind } from '@/lib/dataEngine/dictionary'
import {
  PITCH_HEIGHT,
  PITCH_VIEWBOX,
  PITCH_WIDTH,
  buildFormationTokens,
  scalePitchY,
  shortPlayerName,
  type PitchPlayerToken,
} from '@/lib/dataEngine/pitchGeometry'

export { buildFormationTokens, type PitchPlayerToken }

const STRIPE_COUNT = 12

export function TacticalPitchSvg({
  sportKind,
  svgRef,
  className = 'w-full rounded-sm border border-[#1f3b2c] bg-[#0b1115]',
  onPointerDown,
  onPointerUp,
  players = [],
  onSelectPlayer,
  showPlayerNames = true,
  vectorStart,
  vectorEnd,
  ballPos,
  attackDirectionLabel,
  armedSlotId,
  children,
}: {
  sportKind: EngineSportKind
  svgRef?: Ref<SVGSVGElement>
  className?: string
  onPointerDown?: (e: React.PointerEvent<SVGSVGElement>) => void
  onPointerUp?: (e: React.PointerEvent<SVGSVGElement>) => void
  players?: PitchPlayerToken[]
  onSelectPlayer?: (token: PitchPlayerToken) => void
  showPlayerNames?: boolean
  vectorStart?: { x: number; y: number } | null
  vectorEnd?: { x: number; y: number } | null
  ballPos?: { x: number; y: number } | null
  attackDirectionLabel?: string | null
  armedSlotId?: string | null
  children?: ReactNode
}) {
  const stripeW = 94 / STRIPE_COUNT

  return (
    <svg
      ref={svgRef}
      viewBox={PITCH_VIEWBOX}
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

      <rect x="0" y="0" width={PITCH_WIDTH} height={PITCH_HEIGHT} rx="1.5" fill="#0b1115" />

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

      {/* Outer touchlines & halfway line */}
      <rect x="3" y="3" width="94" height="58" fill="none" stroke="rgba(131, 198, 142, 0.28)" strokeWidth="0.45" />
      <line x1="50" y1="3" x2="50" y2="61" stroke="rgba(131, 198, 142, 0.28)" strokeWidth="0.45" />

      {sportKind === 'rugby' ? (
        <>
          {/* Try lines + H-posts */}
          <line x1="10" y1="3" x2="10" y2="61" stroke="rgba(131, 198, 142, 0.42)" strokeWidth="0.5" />
          <line x1="90" y1="3" x2="90" y2="61" stroke="rgba(131, 198, 142, 0.42)" strokeWidth="0.5" />
          <line x1="10" y1="29" x2="8.5" y2="29" stroke="#ffffff" strokeWidth="0.6" strokeOpacity="0.65" />
          <line x1="10" y1="35" x2="8.5" y2="35" stroke="#ffffff" strokeWidth="0.6" strokeOpacity="0.65" />
          <line x1="9.2" y1="29" x2="9.2" y2="35" stroke="#ffffff" strokeWidth="0.6" strokeOpacity="0.65" />
          <line x1="90" y1="29" x2="91.5" y2="29" stroke="#ffffff" strokeWidth="0.6" strokeOpacity="0.65" />
          <line x1="90" y1="35" x2="91.5" y2="35" stroke="#ffffff" strokeWidth="0.6" strokeOpacity="0.65" />
          <line x1="90.8" y1="29" x2="90.8" y2="35" stroke="#ffffff" strokeWidth="0.6" strokeOpacity="0.65" />
          {/* 22m, 10m, 5m & 15m tramlines */}
          <line x1="25" y1="3" x2="25" y2="61" stroke="rgba(131, 198, 142, 0.28)" strokeDasharray="1.4" strokeWidth="0.4" />
          <line x1="75" y1="3" x2="75" y2="61" stroke="rgba(131, 198, 142, 0.28)" strokeDasharray="1.4" strokeWidth="0.4" />
          <line x1="40" y1="3" x2="40" y2="61" stroke="rgba(131, 198, 142, 0.2)" strokeDasharray="1" strokeWidth="0.35" />
          <line x1="60" y1="3" x2="60" y2="61" stroke="rgba(131, 198, 142, 0.2)" strokeDasharray="1" strokeWidth="0.35" />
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
          <path d="M 17 26.2 A 7.3 7.3 0 0 1 17 37.8" fill="none" stroke="rgba(131, 198, 142, 0.25)" strokeWidth="0.4" />

          <rect x="83" y="15" width="14" height="34" fill="none" stroke="rgba(131, 198, 142, 0.28)" strokeWidth="0.45" />
          <rect x="91.5" y="23" width="5.5" height="18" fill="none" stroke="rgba(131, 198, 142, 0.25)" strokeWidth="0.4" />
          <circle cx="87.5" cy="32" r="0.5" fill="rgba(131, 198, 142, 0.45)" />
          <path d="M 83 26.2 A 7.3 7.3 0 0 0 83 37.8" fill="none" stroke="rgba(131, 198, 142, 0.25)" strokeWidth="0.4" />
        </>
      )}

      {attackDirectionLabel && (
        <text
          x="50"
          y="2.3"
          textAnchor="middle"
          fill="#83c68e"
          fontSize="2.1"
          fontWeight="700"
          fontFamily="Space Mono, monospace"
        >
          {attackDirectionLabel}
        </text>
      )}

      {ballPos && (
        <g filter="url(#ki-glow)">
          <circle cx={ballPos.x} cy={scalePitchY(ballPos.y)} r="2.1" fill="rgba(16, 185, 129, 0.28)" />
          <circle cx={ballPos.x} cy={scalePitchY(ballPos.y)} r="0.95" fill="#ffffff" />
        </g>
      )}

      {vectorStart && (
        <circle
          cx={vectorStart.x}
          cy={scalePitchY(vectorStart.y)}
          r="1.5"
          fill="rgba(52, 211, 153, 0.35)"
          stroke="#34d399"
          strokeWidth="0.5"
        />
      )}
      {vectorStart && vectorEnd && (
        <line
          x1={vectorStart.x}
          y1={scalePitchY(vectorStart.y)}
          x2={vectorEnd.x}
          y2={scalePitchY(vectorEnd.y)}
          stroke="#34d399"
          strokeWidth="0.75"
          strokeDasharray="1.8 1.2"
          markerEnd="url(#ki-arrow-mint)"
        />
      )}

      {[...players]
        .sort((a, b) => {
          const aArmed = armedSlotId && a.slotId === armedSlotId ? 1 : 0
          const bArmed = armedSlotId && b.slotId === armedSlotId ? 1 : 0
          return aArmed - bArmed
        })
        .map((p) => {
          const isHome = p.teamSide === 'home'
          const isArmed = Boolean(armedSlotId && p.slotId === armedSlotId)
          const cx = p.x
          const cy = scalePitchY(p.y)
          return (
            <g
              key={p.slotId}
              data-armed={isArmed ? 'true' : undefined}
              tabIndex={onSelectPlayer ? 0 : undefined}
              role={onSelectPlayer ? 'button' : undefined}
              aria-label={onSelectPlayer ? `#${p.shirtNumber ?? '-'} ${p.name}` : undefined}
              onClick={(e) => {
                if (!onSelectPlayer) return
                e.stopPropagation()
                onSelectPlayer(p)
              }}
              onKeyDown={(e) => {
                if (!onSelectPlayer) return
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  e.stopPropagation()
                  onSelectPlayer(p)
                }
              }}
              className={onSelectPlayer ? 'cursor-pointer focus:outline-none' : undefined}
            >
              {isArmed && (
                <>
                  <circle
                    cx={cx}
                    cy={cy}
                    r="3.2"
                    fill="none"
                    stroke="#7AC78F"
                    strokeWidth="0.6"
                    strokeOpacity="0.85"
                  >
                    <animate
                      attributeName="r"
                      values="2.8;4.3;2.8"
                      dur="1.8s"
                      repeatCount="indefinite"
                    />
                    <animate
                      attributeName="stroke-opacity"
                      values="0.9;0.2;0.9"
                      dur="1.8s"
                      repeatCount="indefinite"
                    />
                  </circle>
                  <circle
                    cx={cx}
                    cy={cy}
                    r="3.1"
                    fill="rgba(122, 199, 143, 0.2)"
                    stroke="#7AC78F"
                    strokeWidth="0.45"
                  />
                </>
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isArmed ? '2.65' : '2.35'}
                fill={isHome ? '#10b981' : '#1e293b'}
                stroke={isArmed ? '#7AC78F' : isHome ? '#a7f3d0' : '#94a3b8'}
                strokeWidth={isArmed ? '0.8' : '0.55'}
                filter={isArmed || isHome ? 'url(#ki-glow)' : undefined}
              />
              <text
                x={cx}
                y={cy + 0.8}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="2.2"
                fontWeight="700"
                fontFamily="Space Mono, monospace"
              >
                {p.shirtNumber ?? '·'}
              </text>
              {showPlayerNames && (
                <text
                  x={cx}
                  y={Math.min(62, cy + 4.4)}
                  textAnchor="middle"
                  fill={isArmed ? '#7AC78F' : '#ffffff'}
                  fillOpacity={isArmed ? '1' : '0.9'}
                  fontSize="1.85"
                  fontWeight={isArmed ? '700' : '600'}
                  fontFamily="Space Mono, monospace"
                >
                  {shortPlayerName(p.name)}
                </text>
              )}
              <title>{`#${p.shirtNumber ?? '-'} ${p.name}`}</title>
            </g>
          )
        })}

      {children}
    </svg>
  )
}


