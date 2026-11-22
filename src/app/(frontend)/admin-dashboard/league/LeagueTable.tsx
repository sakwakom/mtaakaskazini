'use client'
import React, { useState } from 'react'
import Link from 'next/link'

export default function LeagueTable({ initialData }: { initialData: any[] }) {
  const [search, setSearch] = useState('')
  const [sportFilter, setSportFilter] = useState('')

  // Extract unique sports for the dropdown
  const sports = Array.from(new Set(initialData.map(d => d.sportName).filter(Boolean))).sort()

  const filtered = initialData.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) || 
                          (c.series || '').toLowerCase().includes(search.toLowerCase())
    const matchesSport = sportFilter ? c.sportName === sportFilter : true
    return matchesSearch && matchesSport
  })

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-[#0d1411] p-4 border border-[#2a4a3a] rounded-lg">
        <div className="flex gap-4 w-full sm:w-auto flex-1">
          <input
            type="text"
            placeholder="Search competitions or series..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full max-w-sm bg-[#1a2e22] border border-[#2a4a3a] text-white px-4 py-2 rounded focus:outline-none focus:border-[#83c68e] font-mono text-sm"
          />
          <select
            value={sportFilter}
            onChange={e => setSportFilter(e.target.value)}
            className="bg-[#1a2e22] border border-[#2a4a3a] text-white px-4 py-2 rounded focus:outline-none focus:border-[#83c68e] font-mono text-sm"
          >
            <option value="">All Sports</option>
            {sports.map(s => <option key={s as string} value={s as string}>{s as string}</option>)}
          </select>
        </div>
        
        <a
          href="/api/export/competitions"
          className="bg-[#83c68e] text-[#0a0f0d] font-bold uppercase tracking-wider text-xs px-6 py-3 rounded hover:bg-[#9ddaa8] transition-colors whitespace-nowrap"
        >
          Download CSV
        </a>
      </div>

      {/* Table */}
      <div className="bg-[#0d1411] border border-[#2a4a3a] rounded-lg overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-[#1a2e22] text-[#83c68e] font-mono uppercase text-xs tracking-wider">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Season</th>
              <th className="px-4 py-3">Series</th>
              <th className="px-4 py-3">Sport</th>
              <th className="px-4 py-3">Gender</th>
              <th className="px-4 py-3">Tier</th>
              <th className="px-4 py-3 text-center">Active</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2a4a3a]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-500 font-mono">No competitions found matching your filters.</td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id} className="hover:bg-[#16221b] transition-colors">
                  <td className="px-4 py-3 text-white font-medium">
                    {c.name}
                  </td>
                  <td className="px-4 py-3 text-gray-400">{c.season || '-'}</td>
                  <td className="px-4 py-3 text-gray-400">{c.series || '-'}</td>
                  <td className="px-4 py-3 text-gray-400">{c.sportName || '-'}</td>
                  <td className="px-4 py-3 text-gray-400 capitalize">{c.gender || '-'}</td>
                  <td className="px-4 py-3 text-gray-400">{c.tier || '-'}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-block w-2 h-2 rounded-full ${c.active ? 'bg-[#83c68e]' : 'bg-red-500'}`} title={c.active ? 'Active' : 'Inactive'} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="text-xs text-gray-500 font-mono text-right">
        Showing {filtered.length} of {initialData.length} competitions
      </div>
    </div>
  )
}