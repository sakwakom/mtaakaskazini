'use client'

import type { GameStateRow } from '@/lib/scoreStats'

export function GameStateChart({
  rows,
  topNotes,
}: {
  rows: GameStateRow[]
  topNotes: { winning: string; drawing: string; losing: string }
}) {
  return (
    <div className="w-full overflow-x-auto pb-4">
      <div className="min-w-[600px]">
        {/* Headers */}
        <div className="grid grid-cols-[minmax(100px,1fr)_repeat(3,2fr)] gap-4 mb-4">
          <div /> {/* Empty top-left cell */}
          <div>
            <h4 className="type-mono text-[10px] text-white/40 mb-1">Losing</h4>
            <p className="type-mono text-[10px] text-[#ef4444]">{topNotes.losing}</p>
          </div>
          <div>
            <h4 className="type-mono text-[10px] text-white/40 mb-1">Drawing</h4>
            <p className="type-mono text-[10px] text-white/60">{topNotes.drawing}</p>
          </div>
          <div>
            <h4 className="type-mono text-[10px] text-white/40 mb-1">Winning</h4>
            <p className="type-mono text-[10px] text-[#83c68e]">{topNotes.winning}</p>
          </div>
        </div>

        {/* Rows */}
        <div className="space-y-3">
          {rows.map((r) => (
            <div
              key={r.team}
              className="grid grid-cols-[minmax(100px,1fr)_repeat(3,2fr)] gap-4 items-center"
            >
              <span
                className="truncate font-sans text-[13px] font-semibold text-white"
                title={r.team}
              >
                {r.team}
              </span>

              {/* Losing Bar */}
              <div className="relative h-6 w-full bg-white/5 rounded-sm flex items-center group/bar">
                <div
                  className="h-full bg-[#ef4444] transition-all group-hover/bar:brightness-110"
                  style={{ width: `${r.lPct}%` }}
                />
                <span className="absolute left-2 font-mono text-[11px] font-bold text-white pointer-events-none">
                  {r.lPct > 0 ? `${r.lPct}%` : ''}
                </span>
                {/* Hover Tooltip */}
                <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden -translate-x-1/2 whitespace-nowrap border border-dotted border-white/30 bg-[#101a14] px-3 py-1.5 text-[11px] font-mono text-white shadow-float group-hover/bar:block">
                  Losing: {r.l} mins
                </div>
              </div>

              {/* Drawing Bar */}
              <div className="relative h-6 w-full bg-white/5 rounded-sm flex items-center group/bar">
                <div
                  className="h-full bg-white/40 transition-all group-hover/bar:brightness-110"
                  style={{ width: `${r.dPct}%` }}
                />
                <span className="absolute left-2 font-mono text-[11px] font-bold text-white pointer-events-none drop-shadow-md">
                  {r.dPct > 0 ? `${r.dPct}%` : ''}
                </span>
                <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden -translate-x-1/2 whitespace-nowrap border border-dotted border-white/30 bg-[#101a14] px-3 py-1.5 text-[11px] font-mono text-white shadow-float group-hover/bar:block">
                  Drawing: {r.d} mins
                </div>
              </div>

              {/* Winning Bar */}
              <div className="relative h-6 w-full bg-white/5 rounded-sm flex items-center group/bar">
                <div
                  className="h-full bg-[#83c68e] transition-all group-hover/bar:brightness-110"
                  style={{ width: `${r.wPct}%` }}
                />
                <span className="absolute left-2 font-mono text-[11px] font-bold text-[#101a14] pointer-events-none">
                  {r.wPct > 0 ? `${r.wPct}%` : ''}
                </span>
                <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden -translate-x-1/2 whitespace-nowrap border border-dotted border-white/30 bg-[#101a14] px-3 py-1.5 text-[11px] font-mono text-white shadow-float group-hover/bar:block">
                  Winning: {r.w} mins
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
