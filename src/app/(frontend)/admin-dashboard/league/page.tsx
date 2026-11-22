import React from 'react'
import { getPayloadClient } from '@/lib/articles'
import LeagueTable from './LeagueTable'

export const dynamic = 'force-dynamic'

export default async function LeagueDashboardPage() {
  const payload = await getPayloadClient()
  
  const res = await payload.find({
    collection: 'competitions',
    limit: 2000,
    depth: 1,
    overrideAccess: true,
    sort: 'name'
  })

  const data = res.docs.map((c: any) => ({
    id: c.id,
    name: c.name,
    season: c.season,
    series: c.series,
    sportName: typeof c.sport === 'object' ? c.sport?.name : c.sport,
    gender: c.gender,
    tier: c.tier,
    active: c.active
  }))

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-end">
        <div>
          <h1 className="font-display text-4xl uppercase tracking-wider text-white">League Dashboard</h1>
          <p className="text-gray-400 mt-2 text-sm uppercase tracking-widest font-mono">All Competitions Directory</p>
        </div>
      </header>

      <LeagueTable initialData={data} />
    </div>
  )
}