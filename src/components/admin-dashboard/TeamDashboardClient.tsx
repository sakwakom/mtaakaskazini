'use client'
import React, { useState, useEffect } from 'react'

export default function TeamDashboardClient({ competitions, teams }: { competitions: any[], teams: any[] }) {
  const [compId, setCompId] = useState('')
  const [teamId, setTeamId] = useState('')
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!compId || !teamId) return
    setLoading(true)
    fetch(`/api/admin-dashboard/team-stats?competitionId=${compId}&teamId=${teamId}`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [compId, teamId])

  return (
    <div className="space-y-4">
      {/* Top Filter Bar */}
      <div className="flex gap-4 flex-wrap bg-[#0d1411] p-4 border border-[#2a4a3a] rounded-lg">
        <select
          value={compId}
          onChange={(e) => setCompId(e.target.value)}
          className="w-full sm:w-auto sm:min-w-[200px] bg-[#1a2e22] border border-[#2a4a3a] text-white px-4 py-2 rounded focus:outline-none focus:border-[#83c68e] font-mono text-sm"
        >
          <option value="">Select Competition</option>
          {competitions.map(c => <option key={c.id} value={c.id}>{c.name} {c.season ? `(${c.season})` : ''}</option>)}
        </select>
        <select
          value={teamId}
          onChange={(e) => setTeamId(e.target.value)}
          className="w-full sm:w-auto sm:min-w-[200px] bg-[#1a2e22] border border-[#2a4a3a] text-white px-4 py-2 rounded focus:outline-none focus:border-[#83c68e] font-mono text-sm"
        >
          <option value="">Select Team</option>
          {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>

      {!data && !loading && (
        <div className="p-10 text-center border border-[#2a4a3a] rounded-lg bg-[#0d1411] text-gray-500 font-mono text-sm">
          Select a competition and team to load the matrix.
        </div>
      )}

      {loading && <div className="text-[#83c68e] font-mono text-sm animate-pulse">Loading data matrix...</div>}

      {data && !loading && (
        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-start">
          {/* Main Matrix Area */}
          <div className="flex-1 space-y-4 min-w-0 w-full">
            <div className="bg-[#0d1411] border border-[#2a4a3a] rounded-lg overflow-hidden">
              <div className="p-4 border-b border-[#2a4a3a] bg-[#1a2e22]">
                <h2 className="text-white font-bold text-sm">Team events</h2>
                <p className="text-gray-400 text-xs">Click an event to filter. Hold Ctrl/Cmd to multi-select.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-[#1a2e22] text-[#83c68e] font-mono uppercase text-xs tracking-wider border-b border-[#2a4a3a]">
                    <tr>
                      <th className="px-4 py-3 w-1/3">Event</th>
                      {data.rounds.map((r: string) => <th key={r} className="px-4 py-3 text-center">{r}</th>)}
                      <th className="px-4 py-3 text-center bg-[#1a2e22]">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2a4a3a] text-gray-300">
                    {data.eventTypes.map((type: string) => {
                      const total = data.rounds.reduce((acc: number, r: string) => acc + (data.eventsByRound[r]?.[type] || 0), 0)
                      if (total === 0) return null
                      return (
                        <tr key={type} className="hover:bg-[#16221b] transition-colors">
                          <td className="px-4 py-2 font-medium capitalize">{type.replace(/-/g, ' ')}</td>
                          {data.rounds.map((r: string) => (
                            <td key={r} className="px-4 py-2 text-center">{data.eventsByRound[r]?.[type] || 0}</td>
                          ))}
                          <td className="px-4 py-2 text-center font-bold text-white bg-[#1a2e22]">{total}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Quarter Breakdown */}
            <div className="bg-[#0d1411] border border-[#2a4a3a] rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-[#1a2e22] text-[#83c68e] font-mono uppercase text-xs tracking-wider border-b border-[#2a4a3a]">
                    <tr>
                      <th className="px-4 py-3">Quarter</th>
                      {data.rounds.map((r: string) => <th key={r} className="px-4 py-3 text-center">{r}</th>)}
                      <th className="px-4 py-3 text-center bg-[#1a2e22]">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2a4a3a] text-gray-300">
                    {data.quarters.map((q: string) => {
                      const total = data.rounds.reduce((acc: number, r: string) => acc + (data.quarterTotals[r]?.[q] || 0), 0)
                      if (total === 0) return null
                      return (
                        <tr key={q} className="hover:bg-[#16221b] transition-colors">
                          <td className="px-4 py-2 font-medium">{q}</td>
                          {data.rounds.map((r: string) => (
                            <td key={r} className="px-4 py-2 text-center">{data.quarterTotals[r]?.[q] || 0}</td>
                          ))}
                          <td className="px-4 py-2 text-center font-bold text-white bg-[#1a2e22]">{total}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Sidebar - Player Totals */}
          <div className="w-full lg:w-80 bg-[#0d1411] border border-[#2a4a3a] rounded-lg shrink-0">
            <div className="p-4 border-b border-[#2a4a3a] bg-[#1a2e22]">
              <h2 className="text-white font-bold text-sm">Totals by player</h2>
              <p className="text-gray-400 text-xs">Stacked event totals for the season, sorted by volume.</p>
            </div>
            <div className="p-4 space-y-3 max-h-[600px] overflow-y-auto">
              {Object.entries(data.playerTotals as Record<string, Record<string, number>>)
                .sort(([, a], [, b]) => Object.values(b).reduce((x, y) => x + y, 0) - Object.values(a).reduce((x, y) => x + y, 0))
                .map(([player, types]) => {
                  const total = Object.values(types).reduce((a, b) => a + b, 0)
                  if (total === 0) return null
                  return (
                    <div key={player} className="space-y-1">
                      <div className="flex justify-between text-xs text-gray-300">
                        <span className="truncate">{player}</span>
                        <span className="font-mono text-[#83c68e]">{total}</span>
                      </div>
                      <div className="h-2 bg-[#1a2e22] rounded-full overflow-hidden flex">
                        {Object.entries(types).map(([type, count]) => {
                          const pct = (count / total) * 100
                          const colors = ['bg-[#83c68e]', 'bg-blue-500', 'bg-purple-500', 'bg-pink-500', 'bg-yellow-500']
                          const color = colors[type.length % colors.length]
                          return <div key={type} className={`h-full ${color}`} style={{ width: `${pct}%` }} title={`${type}: ${count}`} />
                        })}
                      </div>
                    </div>
                  )
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}