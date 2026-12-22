'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { QuickFixtureImporter } from '@/components/admin/QuickFixtureImporter'
import { QuickLineupImporter } from '@/components/admin/QuickLineupImporter'
import { QuickEventsImporter } from '@/components/admin/QuickEventsImporter'

type SportOption = {
  id: string
  name: string
  slug: string
}

type MatchOption = {
  id: string | number
  label: string
  kickoff?: string
  sportId?: string
  sportSlug?: string
  missingLineups?: boolean
  missingEvents?: boolean
}

function mapMatchDoc(d: Record<string, unknown>): MatchOption {
  const home =
    typeof d.homeTeam === 'object' && d.homeTeam !== null
      ? (d.homeTeam as { name?: string; shortName?: string }).shortName ||
        (d.homeTeam as { name?: string }).name ||
        String(d.home ?? 'Home')
      : String(d.home ?? d.homeTeam ?? 'Home')
  const away =
    typeof d.awayTeam === 'object' && d.awayTeam !== null
      ? (d.awayTeam as { name?: string; shortName?: string }).shortName ||
        (d.awayTeam as { name?: string }).name ||
        String(d.away ?? 'Away')
      : String(d.away ?? d.awayTeam ?? 'Away')

  const kickoffStr = typeof d.kickoff === 'string' ? d.kickoff : ''
  const dateTag = kickoffStr
    ? new Date(kickoffStr).toLocaleDateString('en-KE', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : ''

  const baseTitle =
    typeof d.label === 'string' && d.label.trim()
      ? d.label.trim()
      : `${home} vs ${away}`

  const label = dateTag
    ? `${baseTitle} - ${dateTag} (#${String(d.id ?? '')})`
    : `${baseTitle} (#${String(d.id ?? '')})`

  const sportObj =
    typeof d.sport === 'object' && d.sport !== null
      ? (d.sport as { id?: string | number; slug?: string })
      : null
  const sportId = sportObj?.id != null ? String(sportObj.id) : d.sport != null ? String(d.sport) : ''
  const sportSlug = sportObj?.slug ? String(sportObj.slug) : ''

  const eventsArr = Array.isArray(d.events) ? d.events : []
  const hasLineupsFlag = Boolean(d.lineupsHere)

  return {
    id: String(d.id ?? ''),
    label,
    kickoff: kickoffStr || undefined,
    sportId,
    sportSlug,
    missingLineups: !hasLineupsFlag,
    missingEvents: eventsArr.length === 0,
  }
}

export function MatchImporterWorkbench({ isAdmin = false }: { isAdmin?: boolean }) {
  const [sports, setSports] = useState<SportOption[]>([])
  const [matches, setMatches] = useState<MatchOption[]>([])
  const [selectedMatchId, setSelectedMatchId] = useState<string>('')
  const [loadingMatches, setLoadingMatches] = useState<boolean>(false)
  const [refreshTick, setRefreshTick] = useState<number>(0)

  // Next 100 search & filter state
  const [upcomingQuery, setUpcomingQuery] = useState<string>('')
  const [upcomingSport, setUpcomingSport] = useState<string>('')
  const [upcomingDate, setUpcomingDate] = useState<string>('')

  // Past fixture search & filter state
  const [pastQuery, setPastQuery] = useState<string>('')
  const [pastSport, setPastSport] = useState<string>('')
  const [pastDate, setPastDate] = useState<string>('')
  const [onlyMissingData, setOnlyMissingData] = useState<boolean>(true)
  const [pastResults, setPastResults] = useState<MatchOption[]>([])
  const [searchingPast, setSearchingPast] = useState<boolean>(false)
  const [pastStatusMsg, setPastStatusMsg] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/sports?limit=50&depth=0', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !Array.isArray(data?.docs)) return
        setSports(
          data.docs
            .map((s: Record<string, unknown>) => ({
              id: String(s.id ?? ''),
              name: String(s.name ?? s.slug ?? ''),
              slug: String(s.slug ?? ''),
            }))
            .filter((s: SportOption) => Boolean(s.id)),
        )
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const loadMatches = useCallback(async () => {
    setLoadingMatches(true)
    try {
      const params = new URLSearchParams({
        limit: '100',
        sort: 'kickoff',
        depth: '1',
      })
      const trimmed = upcomingQuery.trim()
      if (trimmed) {
        params.set('where[or][0][home][like]', trimmed)
        params.set('where[or][1][away][like]', trimmed)
        params.set('where[or][2][label][like]', trimmed)
      }
      if (upcomingSport) {
        params.set('where[sport][equals]', upcomingSport)
      }
      if (upcomingDate) {
        params.set('where[kickoff][greater_than_equal]', `${upcomingDate}T00:00:00+03:00`)
        params.set('where[kickoff][less_than_equal]', `${upcomingDate}T23:59:59.999+03:00`)
      } else {
        params.set('where[kickoff][greater_than_equal]', new Date().toISOString())
      }

      const res = await fetch(`/api/matches?${params.toString()}`, { credentials: 'include' })
      if (!res.ok) return
      const data = await res.json()
      const docs: Record<string, unknown>[] = Array.isArray(data?.docs) ? data.docs : []
      let mapped = docs.map(mapMatchDoc).filter((m) => m.id !== '')

      // Fallback if no future kickoff dates exist when unfiltered
      if (mapped.length === 0 && !trimmed && !upcomingSport && !upcomingDate) {
        const fbRes = await fetch('/api/matches?limit=100&sort=kickoff&depth=1', {
          credentials: 'include',
        })
        if (fbRes.ok) {
          const fbData = await fbRes.json()
          const fbDocs: Record<string, unknown>[] = Array.isArray(fbData?.docs) ? fbData.docs : []
          mapped = fbDocs.map(mapMatchDoc).filter((m) => m.id !== '')
        }
      }

      if (trimmed) {
        const q = trimmed.toLowerCase()
        mapped = mapped.filter(
          (m) => m.label.toLowerCase().includes(q) || String(m.id).toLowerCase() === q,
        )
      }

      setMatches(mapped)
      setSelectedMatchId((prev): string => {
        if (prev && mapped.some((m) => m.id === prev)) return prev
        return String(mapped[0]?.id ?? '')
      })
    } catch {
      // Keep existing list on transient errors
    } finally {
      setLoadingMatches(false)
    }
  }, [upcomingDate, upcomingQuery, upcomingSport])

  const searchPastFixtures = useCallback(async () => {
    setSearchingPast(true)
    setPastStatusMsg(null)
    try {
      const params = new URLSearchParams({
        limit: '100',
        sort: '-kickoff',
        depth: '1',
      })
      if (pastDate) {
        params.set('where[kickoff][greater_than_equal]', `${pastDate}T00:00:00+03:00`)
        params.set('where[kickoff][less_than_equal]', `${pastDate}T23:59:59.999+03:00`)
      } else {
        params.set('where[kickoff][less_than]', new Date().toISOString())
      }

      const trimmed = pastQuery.trim()
      if (trimmed) {
        params.set('where[or][0][home][like]', trimmed)
        params.set('where[or][1][away][like]', trimmed)
        params.set('where[or][2][label][like]', trimmed)
      }
      if (pastSport) {
        params.set('where[sport][equals]', pastSport)
      }

      const res = await fetch(`/api/matches?${params.toString()}`, {
        credentials: 'include',
      })
      if (!res.ok) {
        setPastStatusMsg('Could not load past fixtures.')
        return
      }
      const data = await res.json()
      const docs: Record<string, unknown>[] = Array.isArray(data?.docs) ? data.docs : []
      let mapped = docs.map(mapMatchDoc).filter((m) => m.id !== '')

      if (trimmed) {
        const q = trimmed.toLowerCase()
        mapped = mapped.filter(
          (m) => m.label.toLowerCase().includes(q) || String(m.id).toLowerCase() === q,
        )
      }

      if (onlyMissingData) {
        mapped = mapped.filter((m) => Boolean(m.missingLineups) || Boolean(m.missingEvents))
      }

      setPastResults(mapped)
      if (mapped.length === 0) {
        setPastStatusMsg('No matching past fixtures found.')
      }
    } catch {
      setPastStatusMsg('Error searching past fixtures.')
    } finally {
      setSearchingPast(false)
    }
  }, [onlyMissingData, pastDate, pastQuery, pastSport])

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadMatches()
    }, 0)
    return () => window.clearTimeout(id)
  }, [loadMatches])

  function selectMatchFromPast(m: MatchOption) {
    setMatches((prev) => {
      if (prev.some((item) => item.id === m.id)) return prev
      return [m, ...prev]
    })
    setSelectedMatchId(String(m.id))
  }

  return (
    <div className="space-y-4">
      <details className="group rounded-lg border border-[#2a4a3a] bg-[#0d1411] p-4"
      >
        <summary
          title="Import or create match fixtures from sources"
          className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-white select-none hover:text-[#83c68e] transition-colors"
        >
          <span>Create Match / Quick Fixture Importer</span>
          <span className="text-xs font-mono text-[#83c68e] group-open:hidden">Expand</span>
          <span className="text-xs font-mono text-[#9fb3a8] hidden group-open:inline">Collapse</span>
        </summary>
        <div className="mt-3">
          <QuickFixtureImporter
            isAdmin={isAdmin}
            onCreated={() => {
              setRefreshTick((t) => t + 1)
              void loadMatches()
            }}
          />
        </div>
      </details>

      <div className="rounded-lg border border-[#2a4a3a] bg-[#0d1411] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Match Lineups &amp; Events Importer
            </h3>
            <p className="text-xs text-[#9fb3a8]">
              Search by name, filter by sport or date across Next 100 or Past fixtures.
            </p>
          </div>
          <span className="text-xs font-mono text-[#83c68e]">
            {loadingMatches ? 'Loading...' : `${matches.length} matches`}
          </span>
        </div>

        {/* Next 100 filters: Name + Sport + Date */}
        <div className="grid gap-2 md:grid-cols-4">
          <input
            type="text"
            value={upcomingQuery}
            onChange={(e) => setUpcomingQuery(e.target.value)}
            placeholder="Next 100: search team/match name..."
            className="rounded border border-[#2a4a3a] bg-[#121d18] px-3 py-1.5 text-xs text-white"
          />
          <select
            value={upcomingSport}
            onChange={(e) => setUpcomingSport(e.target.value)}
            className="rounded border border-[#2a4a3a] bg-[#121d18] px-2.5 py-1.5 text-xs text-white"
          >
            <option value="">All Sports</option>
            {sports.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={upcomingDate}
            onChange={(e) => setUpcomingDate(e.target.value)}
            className="rounded border border-[#2a4a3a] bg-[#121d18] px-2.5 py-1.5 text-xs text-white"
          />
          <button
            type="button"
            onClick={() => void loadMatches()}
            className="rounded border border-[#3b6650] bg-[#162820] px-3 py-1.5 text-xs font-semibold text-[#83c68e] hover:bg-[#1e362b] cursor-pointer"
          >
            Refresh Next 100
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-semibold text-[#c5d6cd]">Select Match:</label>
          <select
            value={selectedMatchId}
            onChange={(e) => setSelectedMatchId(e.target.value)}
            className="w-full sm:w-auto sm:min-w-[260px] flex-1 rounded border border-[#2a4a3a] bg-[#121d18] px-3 py-1.5 text-xs text-white"
          >
            <option value="">-- Choose a match --</option>
            {matches.map((m) => (
              <option key={String(m.id)} value={String(m.id)}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        {/* Past fixtures search: Name + Sport + Date + Missing Data */}
        <details className="rounded border border-[#233c30] bg-[#101915] p-3">
          <summary className="cursor-pointer text-xs font-semibold text-[#c5d6cd] select-none">
            Search Past Fixtures (by Name, Sport, Date or Missing Lineups/Events)
          </summary>
          <div className="mt-2.5 space-y-2">
            <div className="grid gap-2 md:grid-cols-4">
              <input
                type="text"
                value={pastQuery}
                onChange={(e) => setPastQuery(e.target.value)}
                placeholder="Past: team or match name..."
                className="rounded border border-[#2a4a3a] bg-[#121d18] px-2.5 py-1.5 text-xs text-white"
              />
              <select
                value={pastSport}
                onChange={(e) => setPastSport(e.target.value)}
                className="rounded border border-[#2a4a3a] bg-[#121d18] px-2.5 py-1.5 text-xs text-white"
              >
                <option value="">All Sports</option>
                {sports.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={pastDate}
                onChange={(e) => setPastDate(e.target.value)}
                className="rounded border border-[#2a4a3a] bg-[#121d18] px-2.5 py-1.5 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => void searchPastFixtures()}
                disabled={searchingPast}
                className="rounded border border-[#3b6650] bg-[#162820] px-3 py-1.5 text-xs font-semibold text-[#83c68e] hover:bg-[#1e362b] cursor-pointer"
              >
                {searchingPast ? 'Searching...' : 'Search Past'}
              </button>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[#9fb3a8]">
              <input
                type="checkbox"
                checked={onlyMissingData}
                onChange={(e) => setOnlyMissingData(e.target.checked)}
              />
              Only show past fixtures missing lineups or events
            </label>
            {pastStatusMsg && <p className="text-xs text-[#fcd34d]">{pastStatusMsg}</p>}
            {pastResults.length > 0 && (
              <div className="max-h-48 overflow-y-auto divide-y divide-[#1e362a] rounded border border-[#233c30]">
                {pastResults.map((m) => (
                  <div
                    key={String(m.id)}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs"
                  >
                    <span className="text-white truncate">{m.label}</span>
                    <button
                      type="button"
                      onClick={() => selectMatchFromPast(m)}
                      className="shrink-0 rounded border border-[#3b6650] px-2 py-0.5 text-[11px] font-semibold text-[#83c68e] hover:bg-[#1e362b] cursor-pointer"
                    >
                      Load Match
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </details>

        {selectedMatchId ? (
          <div key={`${selectedMatchId}-${refreshTick}`} className="space-y-4">
            <QuickLineupImporter
              matchId={selectedMatchId}
              isAdmin={isAdmin}
              onApplied={() => {
                setRefreshTick((t) => t + 1)
                void loadMatches()
              }}
            />
            <QuickEventsImporter
              matchId={selectedMatchId}
              sportSlug={
                matches.find((m) => String(m.id) === String(selectedMatchId))?.sportSlug ??
                pastResults.find((m) => String(m.id) === String(selectedMatchId))?.sportSlug ??
                ''
              }
              isAdmin={isAdmin}
              onApplied={() => {
                setRefreshTick((t) => t + 1)
                void loadMatches()
              }}
            />
          </div>
        ) : (
          <p className="text-xs text-[#9fb3a8]">
            Select a match above to import its starting XI, substitutes, or match events.
          </p>
        )}
      </div>
    </div>
  )
}