import { MatchImporterWorkbench } from '@/components/admin-dashboard/MatchImporterWorkbench'
import React from 'react'
import Link from 'next/link'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isAdmin, isSportsStaff, isTechStaff } from '@/access/roles'
import { getMatrixEntities } from '@/lib/adminMatrix'
import DashboardCharts from '@/components/admin-dashboard/DashboardCharts'

export const dynamic = 'force-dynamic'

export default async function AdminOverviewPage() {
  const payload = await getPayloadClient()
  const user = await getCurrentUser()
  if (!user) return null

  const admin = isAdmin(user)
  const sportsAccess = isSportsStaff(user)
  const techAccess = isTechStaff(user)

  // Filter entities based on department access
  const allEntities = getMatrixEntities(payload)
  const visibleEntities = allEntities.filter((e) => {
    if (admin) return true
    if (e.department === 'sports') return sportsAccess
    if (e.department === 'tech') return techAccess
    return false
  })

  // Fetch counts for all visible entities in parallel
  const entitiesWithCounts = await Promise.all(
    visibleEntities.map(async (entity) => {
      try {
        const count = await payload.count({
          collection: entity.collection as any,
          overrideAccess: true,
        })
        return { ...entity, count: count.totalDocs }
      } catch (err) {
        return { ...entity, count: 0 }
      }
    })
  )

  const getCount = (slug: string) => entitiesWithCounts.find(e => e.slug === slug)?.count || 0

  // --- Fetch Chart Data ---
  const allMatches = await payload.find({ collection: 'matches', limit: 1000, depth: 0, overrideAccess: true })
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  const matchCounts: Record<string, number> = {}
  allMatches.docs.forEach((m: any) => {
    if (!m.kickoff) return
    const d = new Date(m.kickoff)
    const label = months[d.getMonth()]
    matchCounts[label] = (matchCounts[label] || 0) + 1
  })
  const matchesByMonth = Object.entries(matchCounts).map(([label, count]) => ({ label, count }))

  const allStartups = await payload.find({ collection: 'startups', limit: 1000, depth: 0, overrideAccess: true })
  const stageCounts: Record<string, number> = {}
  allStartups.docs.forEach((s: any) => {
    const st = s.stage || 'Unknown'
    stageCounts[st] = (stageCounts[st] || 0) + 1
  })
  const startupsByStage = Object.entries(stageCounts).map(([label, count]) => ({ label, count })).sort((a,b) => b.count - a.count).slice(0, 5)
  // ------------------------

  const kpiCards = [
    { label: 'Competitions', value: getCount('competitions'), href: '/admin-dashboard/matrix/competitions' },
    { label: 'Teams', value: getCount('teams'), href: '/admin-dashboard/matrix/teams' },
    { label: 'Players', value: getCount('squad-players'), href: '/admin-dashboard/matrix/squad-players' },
    { label: 'Total Matches', value: getCount('matches'), href: '/admin-dashboard/matrix/matches' },
  ]

  const groups = {
    sports: entitiesWithCounts.filter(e => e.department === 'sports'),
    tech: entitiesWithCounts.filter(e => e.department === 'tech'),
    admin: entitiesWithCounts.filter(e => e.department === 'admin'),
  }

  return (
    <div className="space-y-10">
      <header>
        <h1 className="font-display text-4xl uppercase tracking-wider text-white">System Overview</h1>
        <p className="text-gray-400 mt-2 text-sm uppercase tracking-widest font-mono">Deep dive into all Kaskazini Intel data</p>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((c) => (
          <Link key={c.label} href={c.href} className="block p-6 bg-[#0d1411] border border-[#2a4a3a] rounded-lg hover:border-[#83c68e] transition-colors group">
            <h3 className="text-xs font-mono uppercase tracking-widest text-gray-500 mb-2 group-hover:text-[#83c68e] transition-colors">{c.label}</h3>
            <p className="text-4xl font-bold text-white">{c.value.toLocaleString()}</p>
          </Link>
        ))}
      </div>

      {/* Charts */}
      <DashboardCharts matchesByMonth={matchesByMonth} startupsByStage={startupsByStage} />

      {/* Data Matrix Sections */}
      {Object.entries(groups).map(([dept, items]) => {
        if (items.length === 0) return null
        return (
          <details key={dept} className="group space-y-4">
            <summary title={dept === "sports" ? "All sports matches, teams, and stats" : dept === "tech" ? "Startups, funding, and tech insights" : "Articles, jobs, and editorial content"} className="cursor-pointer list-none flex items-center justify-between text-[#83c68e] font-mono uppercase tracking-wider text-sm border-b border-[#2a4a3a] pb-2 select-none hover:text-white transition-colors">
              <span className="capitalize">{dept} Data</span>
              <span className="text-[10px] font-mono tracking-wider text-[#83c68e] group-open:hidden">[ EXPAND ]</span>
              <span className="text-[10px] font-mono tracking-wider text-gray-500 hidden group-open:inline">[ COLLAPSE ]</span>
            </summary>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pt-4">
              {items.map((e) => (
                <Link
                  key={e.slug}
                  href={`/admin-dashboard/matrix/${e.slug}`}
                  className="bg-[#0d1411] border border-[#2a4a3a] rounded-lg p-5 hover:border-[#83c68e] transition-colors group flex items-start gap-4"
                >
                  <div className="bg-[#1a2e22] p-3 rounded-lg text-[#83c68e] group-hover:bg-[#83c68e] group-hover:text-[#0a0f0d] transition-colors">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={e.icon} />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-white font-bold">{e.name}</h3>
                    {e.description && <p className="text-gray-400 text-[10px] mt-1 leading-tight">{e.description}</p>}
                    <p className="text-gray-500 font-mono text-xs mt-1">{e.count.toLocaleString()} records</p>
                  </div>
                </Link>
              ))}
            </div>
          </details>
        )
      })}

      {/* Quick Actions */}
      <div className="bg-[#0d1411] border border-[#2a4a3a] rounded-lg p-6">
        <h3 className="text-sm font-bold uppercase tracking-widest text-white mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link href="/Kaskazini/collections/matches/create" className="block p-3 bg-[#1a2e22] hover:bg-[#21402f] text-[#83c68e] text-sm font-medium rounded transition-colors text-center border border-[#2a4a3a]">
            + Create Match
          </Link>
          <Link href="/Kaskazini/collections/teams/create" className="block p-3 bg-[#1a2e22] hover:bg-[#21402f] text-[#83c68e] text-sm font-medium rounded transition-colors text-center border border-[#2a4a3a]">
            + Add Team
          </Link>
          <Link href="/Kaskazini/collections/articles/create" className="block p-3 bg-[#1a2e22] hover:bg-[#21402f] text-[#83c68e] text-sm font-medium rounded transition-colors text-center border border-[#2a4a3a]">
            + Write Article
          </Link>
        </div>
      <div className="mt-6">
        <MatchImporterWorkbench isAdmin={admin} />
      </div>
      </div>
    </div>
  )
}