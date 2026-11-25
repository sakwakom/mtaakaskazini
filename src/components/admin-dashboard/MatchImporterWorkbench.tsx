'use client'

import React, { useEffect, useState } from 'react'
import { QuickFixtureImporter } from '@/components/admin/QuickFixtureImporter'
import { QuickLineupImporter } from '@/components/admin/QuickLineupImporter'
import { QuickEventsImporter } from '@/components/admin/QuickEventsImporter'

type MatchOption = {
  id: string | number
  label: string
}

export function MatchImporterWorkbench() {
  const [matches, setMatches] = useState<MatchOption[]>([])
  const [selectedMatchId, setSelectedMatchId] = useState<string>('')
  const [loadingMatches, setLoadingMatches] = useState(false)

  async function loadMatches(preferredId?: string | number) {
    setLoadingMatches(true)
    try {
      const res = await fetch('/api/matches?limit=100&depth=1&sort=-createdAt', {
        credentials: 'include',
      })
      if (!res.ok) return
      const data = await res.json()
      const docs = Array.isArray(data?.docs) ? data.docs : []
      const options: MatchOption[] = docs.map((m: any) => {
        const homeName = typeof m?.homeTeam === 'object' ? m?.homeTeam?.name : m?.homeTeam
        const awayName = typeof m?.awayTeam === 'object' ? m?.awayTeam?.name : m?.awayTeam
        const title =
          m?.title ||
          m?.label ||
          (homeName && awayName ? `${homeName} vs ${awayName}` : `Match #${m?.id}`)
        return { id: m.id, label: `${title} (#${m.id})` }
      })
      setMatches(options)

      if (preferredId !== undefined && preferredId !== null && String(preferredId) !== '') {
        setSelectedMatchId(String(preferredId))
      } else if (options.length > 0) {
        setSelectedMatchId((prev) => prev || String(options[0].id))
      }
    } catch {
      // Ignore transient load error
    } finally {
      setLoadingMatches(false)
    }
  }

  useEffect(() => {
    void loadMatches()
  }, [])

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[#2a4a3a] bg-[#0d1411] p-4">
        <h2 className="mb-3 text-base font-semibold text-white">Create Match / Quick Fixture Importer</h2>
        <QuickFixtureImporter
          onCreated={(created) => {
            void loadMatches(created?.id)
          }}
        />
      </section>

      <section className="rounded-lg border border-[#2a4a3a] bg-[#0d1411] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-white">Quick Lineup &amp; Match Events Importer</h2>

          <div className="flex items-center gap-2">
            <label htmlFor="dashboard-match-select" className="text-xs font-medium text-[#9fb3a8]">
              Target Match:
            </label>
            <select
              id="dashboard-match-select"
              value={selectedMatchId}
              onChange={(e) => setSelectedMatchId(e.target.value)}
              disabled={loadingMatches}
              className="rounded border border-[#2a4a3a] bg-[#121d18] px-2.5 py-1.5 text-xs text-white"
            >
              <option value="">
                {loadingMatches ? 'Loading matches...' : 'Select a match...'}
              </option>
              {matches.map((m) => (
                <option key={String(m.id)} value={String(m.id)}>
                  {m.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void loadMatches(selectedMatchId)}
              className="rounded border border-[#2a4a3a] bg-[#1a2e22] text-[#83c68e] hover:bg-[#21402f]"
            >
              Refresh
            </button>
          </div>
        </div>

        {selectedMatchId ? <QuickLineupImporter matchId={selectedMatchId} /> : null}

        {selectedMatchId ? (
          <QuickEventsImporter matchId={selectedMatchId} />
        ) : (
          <p className="text-xs text-[#9fb3a8]">
            Select or create a match above to activate Quick Match Events Importer.
          </p>
        )}
      </section>
    </div>
  )
}