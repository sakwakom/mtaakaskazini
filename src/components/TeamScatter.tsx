'use client'

import { useState } from 'react'

export function TeamScatter({
  data,
  logos = {},
  xLabel,
  yLabel,
}: {
  data: { team: string; cs: number; fts: number }[]
  logos?: Record<string, string>
  xLabel: string
  yLabel: string
}) {
  const [hovered, setHovered] = useState<string | null>(null)

  const maxX = Math.max(...data.map((d) => d.cs), 1)
  const maxY = Math.max(...data.map((d) => d.fts), 1)

  return (
    <div className="relative w-full h-[450px] border-l border-b border-dotted border-white/20 mt-6 mb-12 ml-6">
      {/* Axes Labels */}
      <div className="absolute -left-8 top-1/2 -translate-y-1/2 -rotate-90 font-mono text-[11px] uppercase tracking-widest text-white/60 whitespace-nowrap">
        {yLabel}
      </div>
      <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 font-mono text-[11px] uppercase tracking-widest text-white/60 whitespace-nowrap">
        {xLabel}
      </div>

      {/* Grid Lines & Ticks */}
      {[0.25, 0.5, 0.75, 1].map((p) => (
        <div
          key={`y-${p}`}
          className="absolute w-full border-t border-dotted border-white/10"
          style={{ bottom: `${p * 100}%` }}
        />
      ))}
      {[0.25, 0.5, 0.75, 1].map((p) => (
        <div
          key={`x-${p}`}
          className="absolute h-full border-l border-dotted border-white/10"
          style={{ left: `${p * 100}%` }}
        />
      ))}

      {/* Data Points */}
      {data.map((d) => {
        // Add a tiny offset so dots don't sit exactly on the axis line
        const left = Math.max(2, (d.cs / maxX) * 100)
        const bottom = Math.max(2, (d.fts / maxY) * 100)

        const logo = logos[d.team.toLowerCase().trim()]
        const isHovered = hovered === d.team

        return (
          <div
            key={d.team}
            className="absolute -translate-x-1/2 translate-y-1/2 cursor-pointer z-10 hover:z-50 transition-all duration-200"
            style={{ left: `${left}%`, bottom: `${bottom}%` }}
            onMouseEnter={() => setHovered(d.team)}
            onMouseLeave={() => setHovered(null)}
          >
            <div
              className={`relative flex h-10 w-10 items-center justify-center rounded-full bg-[#101a14] border border-white/20 shadow-card transition-transform ${
                isHovered
                  ? 'scale-125 border-[#83c68e] shadow-[0_0_15px_rgba(131,198,142,0.4)]'
                  : ''
              }`}
            >
              {logo ? (
                <img src={logo} alt={d.team} className="h-6 w-6 object-contain" />
              ) : (
                <span className="text-[11px] font-bold text-white">
                  {d.team.substring(0, 2).toUpperCase()}
                </span>
              )}
            </div>

            {/* Tooltip */}
            {isHovered && (
              <div className="pointer-events-none absolute bottom-full left-1/2 mb-3 -translate-x-1/2 whitespace-nowrap border border-dotted border-white/30 bg-[#101a14] px-4 py-2.5 text-[12px] font-mono text-white shadow-float z-50">
                <strong className="text-white font-sans text-[14px] block mb-1">{d.team}</strong>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#83c68e]" />
                  <span>{d.cs} Clean Sheets</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="h-2 w-2 rounded-full bg-[#ef4444]" />
                  <span>{d.fts} Failed to Score</span>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
