import React from 'react'
import Link from 'next/link'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isAdmin, isSportsStaff, isTechStaff } from '@/access/roles'
import { MATRIX_ENTITIES } from '@/lib/adminMatrix'

export const dynamic = 'force-dynamic'

export default async function AdminOverviewPage() {
  const payload = await getPayloadClient()
  const user = await getCurrentUser()
  if (!user) return null

  const admin = isAdmin(user)
  const sportsAccess = isSportsStaff(user)
  const techAccess = isTechStaff(user)

  // Filter entities based on department access
  const visibleEntities = MATRIX_ENTITIES.filter((e) => {
    if (admin) return true
    if (e.department === 'sports') return sportsAccess
    if (e.department === 'tech') return techAccess
    return false // Admin-only entities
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

  const kpiCards = [
    { label: 'Competitions', value: getCount('competitions'), href: '/admin-dashboard/league' },
    { label: 'Teams', value: getCount('teams'), href: '/admin-dashboard/teams' },
    { label: 'Players', value: getCount('players'), href: '/admin-dashboard/players' },
    { label: 'Total Matches', value: getCount('matches'), href: '/admin-dashboard/fixtures' },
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

      {/* Data Matrix Sections */}
      {Object.entries(groups).map(([dept, items]) => {
        if (items.length === 0) return null
        return (
          <div key={dept} className="space-y-4">
            <h2 className="text-[#83c68e] font-mono uppercase tracking-wider text-sm border-b border-[#2a4a3a] pb-2 capitalize">
              {dept} Data
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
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
                    <p className="text-gray-500 font-mono text-xs mt-1">{e.count.toLocaleString()} records</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )
      })}

      {/* Quick Actions */}
      <div className="bg-[#0d1411] border border-[#2a4a3a] rounded-lg p-6">
        <h3 className="text-sm font-bold uppercase tracking-widest text-white mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link href="/admin/collections/matches/create" className="block p-3 bg-[#1a2e22] hover:bg-[#21402f] text-[#83c68e] text-sm font-medium rounded transition-colors text-center border border-[#2a4a3a]">
            + Create Match
          </Link>
          <Link href="/admin/collections/teams/create" className="block p-3 bg-[#1a2e22] hover:bg-[#21402f] text-[#83c68e] text-sm font-medium rounded transition-colors text-center border border-[#2a4a3a]">
            + Add Team
          </Link>
          <Link href="/admin/collections/articles/create" className="block p-3 bg-[#1a2e22] hover:bg-[#21402f] text-[#83c68e] text-sm font-medium rounded transition-colors text-center border border-[#2a4a3a]">
            + Write Article
          </Link>
        </div>
      </div>
    </div>
  )
}