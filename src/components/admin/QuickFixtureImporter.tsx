'use client'

import React, { useEffect, useState } from 'react'
import { DuplicateConflictModal } from './DuplicateConflictModal'
import { QuickEventsImporter } from './QuickEventsImporter'
import { ImporterSourceBar } from './ImporterSourceBar'
import type { DuplicateCandidate, DuplicateConflictPayload } from '@/lib/importer/types'

type OptionItem = { id: string | number; label: string }

type Props = {
  onCreated?: (match: { id?: string | number; label?: string }) => void
}

export function QuickFixtureImporter({ onCreated }: Props) {
  const [competitions, setCompetitions] = useState<OptionItem[]>([])
  const [teams, setTeams] = useState<OptionItem[]>([])
  const [stadiums, setStadiums] = useState<OptionItem[]>([])

  const [competitionId, setCompetitionId] = useState('')
  const [round, setRound] = useState('')
  const [homeTeamId, setHomeTeamId] = useState('')
  const [awayTeamId, setAwayTeamId] = useState('')
  const [kickoffLocal, setKickoffLocal] = useState('')

  const [stadiumMode, setStadiumMode] = useState<'existing' | 'new'>('existing')
  const [stadiumId, setStadiumId] = useState('')
  const [stadiumName, setStadiumName] = useState('')
  const [stadiumLocation, setStadiumLocation] = useState('')
  const [stadiumCounty, setStadiumCounty] = useState('')
  const [stadiumOwnership, setStadiumOwnership] = useState<'public' | 'private'>('public')
  const [privateOwnerType, setPrivateOwnerType] = useState('')

  const [ignoreDuplicateFixture, setIgnoreDuplicateFixture] = useState(false)
  const [forceDistinctStadiumName, setForceDistinctStadiumName] = useState<string | undefined>(
    undefined,
  )

  const [conflict, setConflict] = useState<DuplicateConflictPayload | null>(null)
  const [createdMatchId, setCreatedMatchId] = useState<string | number | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [isError, setIsError] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([
      fetch('/api/competitions?limit=200&depth=0', { credentials: 'include' }).then((r) =>
        r.ok ? r.json() : { docs: [] },
      ),
      fetch('/api/teams?limit=500&depth=0', { credentials: 'include' }).then((r) =>
        r.ok ? r.json() : { docs: [] },
      ),
      fetch('/api/stadiums?limit=500&depth=0', { credentials: 'include' }).then((r) =>
        r.ok ? r.json() : { docs: [] },
      ),
    ])
      .then(([compData, teamData, stadiumData]) => {
        if (!active) return
        setCompetitions(
          (compData.docs ?? []).map(
            (d: { id: string | number; name?: string; title?: string }) => ({
              id: d.id,
              label: d.name || d.title || `Competition ${d.id}`,
            }),
          ),
        )
        setTeams(
          (teamData.docs ?? []).map(
            (d: { id: string | number; displayName?: string; name?: string }) => ({
              id: d.id,
              label: d.displayName || d.name || `Team ${d.id}`,
            }),
          ),
        )
        setStadiums(
          (stadiumData.docs ?? []).map(
            (d: { id: string | number; name?: string; county?: string }) => ({
              id: d.id,
              label: d.county ? `${d.name} (${d.county})` : d.name || `Stadium ${d.id}`,
            }),
          ),
        )
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  async function submitFixture(overrides?: {
    stadiumId?: string | number | null
    ignoreDuplicateFixture?: boolean
    forceDistinctStadiumName?: string
  }) {
    setSubmitting(true)
    setStatusMessage(null)
    setIsError(false)

    const kickoffIso = kickoffLocal ? new Date(kickoffLocal).toISOString() : ''
    const effectiveStadiumId =
      overrides?.stadiumId !== undefined
        ? overrides.stadiumId
        : stadiumMode === 'existing'
          ? stadiumId || null
          : null

    const effectiveDistinctName = overrides?.forceDistinctStadiumName ?? forceDistinctStadiumName

    const stadiumInput =
      stadiumMode === 'new' && !effectiveStadiumId && stadiumName.trim()
        ? {
            name: stadiumName.trim(),
            location: stadiumLocation.trim(),
            county: stadiumCounty.trim(),
            ownership: stadiumOwnership,
            ...(stadiumOwnership === 'private' && privateOwnerType.trim()
              ? { privateOwnerType: privateOwnerType.trim() }
              : {}),
            ...(effectiveDistinctName ? { forceDistinctName: effectiveDistinctName } : {}),
          }
        : undefined

    try {
      const res = await fetch('/api/importer/fixtures', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          competitionId,
          round: round.trim(),
          homeTeamId,
          awayTeamId,
          kickoff: kickoffIso,
          stadiumId: effectiveStadiumId,
          stadiumInput,
          ignoreDuplicateFixture: overrides?.ignoreDuplicateFixture ?? ignoreDuplicateFixture,
        }),
      })

      const data = await res.json()
      if (res.status === 409 && data.conflict) {
        setConflict(data.conflict)
        return
      }
      if (!res.ok) {
        setIsError(true)
        setStatusMessage(data.error || 'Could not create fixture.')
        return
      }

      setConflict(null)
      setStatusMessage(`Created fixture: ${data.match?.label ?? `Match #${data.match?.id}`}.`)
      if (data.match?.id) setCreatedMatchId(data.match.id); onCreated?.(data.match ?? {})
    } catch (err) {
      setIsError(true)
      setStatusMessage(err instanceof Error ? err.message : 'Network error creating fixture.')
    } finally {
      setSubmitting(false)
    }
  }

  function handleUseExisting(candidate: DuplicateCandidate) {
    const code = conflict?.code
    setConflict(null)
    if (code === 'DUPLICATE_STADIUM') {
      setStadiumMode('existing')
      setStadiumId(String(candidate.id))
      void submitFixture({ stadiumId: candidate.id })
    } else if (code === 'DUPLICATE_FIXTURE') {
      setStatusMessage(`Reusing existing fixture: ${candidate.title} (#${candidate.id}).`)
      setCreatedMatchId(candidate.id); onCreated?.({ id: candidate.id, label: candidate.title })
    }
  }

  function handleKeepBoth() {
    const code = conflict?.code
    setConflict(null)
    if (code === 'DUPLICATE_FIXTURE') {
      setIgnoreDuplicateFixture(true)
      void submitFixture({ ignoreDuplicateFixture: true })
    } else if (code === 'DUPLICATE_STADIUM') {
      const distinct = stadiumCounty.trim()
        ? `${stadiumName.trim()} (${stadiumCounty.trim()})`
        : `${stadiumName.trim()} (Alt)`
      setForceDistinctStadiumName(distinct)
      void submitFixture({ forceDistinctStadiumName: distinct })
    }
  }

  return (
    <div
      style={{
        padding: 14,
        margin: '12px 0',
        border: '1px solid #2a4a3a',
        borderRadius: 8,
        background: '#0d1411',
      }}
    >
      <strong style={{ fontSize: 14, display: 'block', marginBottom: 10 }}>
        Quick Fixture Importer
      </strong>
      <ImporterSourceBar mode="fixtures" onExtracted={(text) => setStatusMessage("Extracted: " + text.slice(0, 140))} />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 10,
        }}
      >
        <label style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
          Competition *
          <select
            value={competitionId}
            onChange={(e) => setCompetitionId(e.target.value)}
            style={{ padding: 6, fontSize: 12 }}
          >
            <option value="">-- Select competition --</option>
            {competitions.map((c) => (
              <option key={String(c.id)} value={String(c.id)}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <label style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
          Round / Gameweek
          <input
            type="text"
            value={round}
            onChange={(e) => setRound(e.target.value)}
            placeholder="e.g. Round 8 or Matchweek 1"
            style={{ padding: 6, fontSize: 12 }}
          />
        </label>

        <label style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
          Home Team *
          <select
            value={homeTeamId}
            onChange={(e) => setHomeTeamId(e.target.value)}
            style={{ padding: 6, fontSize: 12 }}
          >
            <option value="">-- Home team --</option>
            {teams.map((t) => (
              <option key={String(t.id)} value={String(t.id)}>
                {t.label}
              </option>
            ))}
          </select>
        </label>

        <label style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
          Away Team *
          <select
            value={awayTeamId}
            onChange={(e) => setAwayTeamId(e.target.value)}
            style={{ padding: 6, fontSize: 12 }}
          >
            <option value="">-- Away team --</option>
            {teams.map((t) => (
              <option key={String(t.id)} value={String(t.id)}>
                {t.label}
              </option>
            ))}
          </select>
        </label>

        <label style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
          Kickoff *
          <input
            type="datetime-local"
            value={kickoffLocal}
            onChange={(e) => setKickoffLocal(e.target.value)}
            style={{ padding: 6, fontSize: 12 }}
          />
        </label>
      </div>

      <div style={{ marginTop: 10, display: 'flex', gap: 16, alignItems: 'center', fontSize: 12 }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <input
            type="radio"
            name="stadiumMode"
            checked={stadiumMode === 'existing'}
            onChange={() => setStadiumMode('existing')}
          />
          Existing stadium
        </label>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <input
            type="radio"
            name="stadiumMode"
            checked={stadiumMode === 'new'}
            onChange={() => setStadiumMode('new')}
          />
          New stadium
        </label>
      </div>

      {stadiumMode === 'existing' ? (
        <div style={{ marginTop: 8 }}>
          <select
            value={stadiumId}
            onChange={(e) => setStadiumId(e.target.value)}
            style={{ padding: 6, fontSize: 12, minWidth: 260 }}
          >
            <option value="">-- Auto-resolve from home ground or leave blank --</option>
            {stadiums.map((s) => (
              <option key={String(s.id)} value={String(s.id)}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div
          style={{
            marginTop: 8,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 8,
          }}
        >
          <input
            type="text"
            value={stadiumName}
            onChange={(e) => setStadiumName(e.target.value)}
            placeholder="Stadium name *"
            style={{ padding: 6, fontSize: 12 }}
          />
          <input
            type="text"
            value={stadiumLocation}
            onChange={(e) => setStadiumLocation(e.target.value)}
            placeholder="Location / Ward *"
            style={{ padding: 6, fontSize: 12 }}
          />
          <input
            type="text"
            value={stadiumCounty}
            onChange={(e) => setStadiumCounty(e.target.value)}
            placeholder="County *"
            style={{ padding: 6, fontSize: 12 }}
          />
          <select
            value={stadiumOwnership}
            onChange={(e) => setStadiumOwnership(e.target.value as 'public' | 'private')}
            style={{ padding: 6, fontSize: 12 }}
          >
            <option value="public">Public</option>
            <option value="private">Private</option>
          </select>
          {stadiumOwnership === 'private' && (
            <input
              type="text"
              value={privateOwnerType}
              onChange={(e) => setPrivateOwnerType(e.target.value)}
              placeholder="Private owner type"
              style={{ padding: 6, fontSize: 12 }}
            />
          )}
        </div>
      )}

      <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          type="button"
          onClick={() => void submitFixture()}
          disabled={submitting || !competitionId || !homeTeamId || !awayTeamId || !kickoffLocal}
          style={{ padding: '6px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
        >
          {submitting ? 'Creating...' : 'Create Fixture'}
        </button>

        {statusMessage && (
          <span
            style={{
              fontSize: 12,
              color: isError ? '#fca5a5' : '#83c68e',
            }}
          >
            {statusMessage}
          </span>
        )}
      </div>

      
      {createdMatchId ? <QuickEventsImporter matchId={createdMatchId} /> : null}

      <DuplicateConflictModal
        conflict={conflict}
        onCancel={() => setConflict(null)}
        onUseExisting={handleUseExisting}
        onKeepBoth={handleKeepBoth}
      />
    </div>
  )
}
