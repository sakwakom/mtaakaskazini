import React from 'react'
import { getPayloadClient } from '@/lib/articles'
import TeamDashboardClient from '@/components/admin-dashboard/TeamDashboardClient'

export default async function TeamDashboardPage() {
  const payload = await getPayloadClient()
  
  const [compsRes, teamsRes] = await Promise.all([
    payload.find({ collection: 'competitions', limit: 500, depth: 0, overrideAccess: true, sort: 'name' }),
    payload.find({ collection: 'teams', limit: 1000, depth: 0, overrideAccess: true, sort: 'name' }),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display text-white">Team Dashboard</h1>
        <p className="text-gray-400 mt-2 text-sm">Select a competition and team to view detailed event breakdowns.</p>
      </div>
      <TeamDashboardClient
        competitions={compsRes.docs.map((c: any) => ({ id: c.id, name: c.name, season: c.season }))}
        teams={teamsRes.docs.map((t: any) => ({ id: t.id, name: t.name }))}
      />
    </div>
  )
}