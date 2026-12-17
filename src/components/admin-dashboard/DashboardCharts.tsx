'use client'
import React from 'react'

export default function DashboardCharts({ matchesByMonth, startupsByStage }: { matchesByMonth: any[], startupsByStage: any[] }) {
  const maxMatch = Math.max(...matchesByMonth.map(m => m.count), 1)
  const totalStartups = startupsByStage.reduce((acc, curr) => acc + curr.count, 0)
  const colors = ['#83c68e', '#3b82f6', '#a855f7', '#ec4899', '#eab308']

  let currentOffset = 0

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      {/* Line/Bar Chart: Matches */}
      <div className="bg-[#0d1411] border border-[#2a4a3a] rounded-lg p-6 flex flex-col min-h-[20rem] sm:h-80">
        <h3 className="text-sm font-bold uppercase tracking-widest text-white mb-6">Matches per Month</h3>
        <div className="flex-1 flex items-end gap-2 h-full pb-4 overflow-x-auto">
          {matchesByMonth.length === 0 && <div className="w-full h-full flex items-center justify-center text-xs text-gray-500 font-mono">No match data available</div>}
          {matchesByMonth.map((m, i) => {
            const heightPct = (m.count / maxMatch) * 100
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-2 group">
                <div className="w-full relative flex-1 flex items-end">
                  <div 
                    className="w-full bg-[#83c68e] rounded-t transition-all duration-500 group-hover:bg-[#9ddaa8]"
                    style={{ height: `${heightPct}%` }}
                  />
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 text-xs font-mono text-[#83c68e]">
                    {m.count}
                  </div>
                </div>
                <span className="text-[10px] font-mono text-gray-500 uppercase">{m.label}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Donut Chart: Startups */}
      <div className="bg-[#0d1411] border border-[#2a4a3a] rounded-lg p-6 flex flex-col sm:flex-row items-center gap-6 sm:gap-0 min-h-[20rem] sm:h-80">
        <div className="w-full sm:w-1/2 flex justify-center relative">
          {totalStartups === 0 && <div className="absolute inset-0 flex items-center justify-center text-xs text-gray-500 font-mono z-10 text-center px-4">No startup data</div>}
          <svg viewBox="0 0 36 36" className="w-40 h-40 -rotate-90">
            <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="#1a2e22" strokeWidth="4" />
            {startupsByStage.map((s, i) => {
              const pct = (s.count / totalStartups) * 100
              const offset = currentOffset
              currentOffset += pct
              return (
                <circle
                  key={i}
                  cx="18" cy="18" r="15.915"
                  fill="transparent"
                  stroke={colors[i % colors.length]}
                  strokeWidth="4"
                  strokeDasharray={`${pct} ${100 - pct}`}
                  strokeDashoffset={100 - offset}
                  className="transition-all duration-500"
                />
              )
            })}
          </svg>
        </div>
        <div className="w-full sm:w-1/2 space-y-2">
          <h3 className="text-sm font-bold uppercase tracking-widest text-white mb-4">Startups by Stage</h3>
          {startupsByStage.map((s, i) => (
            <div key={i} className="flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-2 text-gray-400 capitalize">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: colors[i % colors.length] }} />
                {s.label}
              </div>
              <span className="text-white">{s.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}