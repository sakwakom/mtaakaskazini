'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { DuplicateConflictModal } from './DuplicateConflictModal'
import { QuickEventsImporter } from './QuickEventsImporter'
import { ImporterSourceBar } from './ImporterSourceBar'
import type { DuplicateCandidate, DuplicateConflictPayload } from '@/lib/importer/types'

type TeamOption = {
  id: string | number
  label: string
  sportId?: string
  gender?: string
}

type CompetitionOption = {
  id: string | number
  label: string
  sportId?: string
  gender?: string
  allowedTeamIds: Set<string>
}

type OptionItem = { id: string | number; label: string }

type Props = {
  isAdmin?: boolean
  onCreated?: (match: { id?: string | number; label?: string }) => void
}

const CARD_SHADOW = '0 2px 10px rgba(0, 0, 0, 0.34)'
const CONTROL_STYLE: React.CSSProperties = {
  height: 40,
  padding: '0 12px',
  fontSize: 13,
  borderRadius: 6,
  border: '1px solid #2a4a3a',
  background: '#090e0c',
  color: '#e2e8f0',
  width: '100%',
}
const LABEL_STYLE: React.CSSProperties = {
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: '#9fb3a8',
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
}

function idVal(raw: unknown): string {
  if (raw && typeof raw === 'object') {
    const obj = raw as { id?: unknown; value?: unknown }
    return String(obj.id ?? obj.value ?? '')
  }
  return String(raw ?? '')
}

function parseCompetition(d: Record<string, unknown>): CompetitionOption {
  const allowedTeamIds = new Set<string>()
  const entryTeams = Array.isArray(d.entryTeams) ? d.entryTeams : []
  for (const t of entryTeams) {
    const tid = idVal(t)
    if (tid) allowedTeamIds.add(tid)
  }
  const entries = Array.isArray(d.entries) ? d.entries : []
  for (const e of entries) {
    if (e && typeof e === 'object') {
      const row = e as { team?: unknown; eliminated?: unknown }
      if (!row.eliminated) {
        const tid = idVal(row.team)
        if (tid) allowedTeamIds.add(tid)
      }
    }
  }

  return {
    id: idVal(d.id),
    label: String(d.name || d.title || `Competition ${idVal(d.id)}`),
    sportId: idVal(d.sport) || undefined,
    gender: typeof d.gender === 'string' && d.gender ? d.gender : undefined,
    allowedTeamIds,
  }
}

export function QuickFixtureImporter({ isAdmin = false, onCreated }: Props) {
  const [resetSignal, setResetSignal] = useState(0)

  function handleClear() {
    setCompetitionId('')
    setRound('')
    setHomeTeamId('')
    setAwayTeamId('')
    setKickoffLocal('')
    setStadiumMode('existing')
    setStadiumId('')
    setStadiumName('')
    setStadiumLocation('')
    setStadiumCounty('')
    setStadiumOwnership('public')
    setPrivateOwnerType('')
    setIgnoreDuplicateFixture(false)
    setForceDistinctStadiumName(undefined)
    setConflict(null)
    setCreatedMatchId(null)
    setStatusMessage(null)
    setIsError(false)
    setResetSignal((n) => n + 1)
  }

  const [competitions, setCompetitions] = useState<CompetitionOption[]>([])
  const [teams, setTeams] = useState<TeamOption[]>([])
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
          ((compData.docs ?? []) as Record<string, unknown>[]).map(parseCompetition),
        )
        setTeams(
          ((teamData.docs ?? []) as Record<string, unknown>[]).map((d) => ({
            id: idVal(d.id),
            label: String(d.displayName || d.name || `Team ${idVal(d.id)}`),
            sportId: idVal(d.sport) || undefined,
            gender: typeof d.gender === 'string' && d.gender ? d.gender : undefined,
          })),
        )
        setStadiums(
          ((stadiumData.docs ?? []) as Record<string, unknown>[]).map((d) => ({
            id: idVal(d.id),
            label: d.county ? `${String(d.name)} (${String(d.county)})` : String(d.name || `Stadium ${idVal(d.id)}`),
          })),
        )
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const selectedCompetition = useMemo(
    () => competitions.find((c) => String(c.id) === String(competitionId)) ?? null,
    [competitions, competitionId],
  )

  const eligibleTeams = useMemo(() => {
    if (!selectedCompetition) return teams
    let list = teams
    if (selectedCompetition.allowedTeamIds.size > 0) {
      list = list.filter((t) => selectedCompetition.allowedTeamIds.has(String(t.id)))
    }
    if (selectedCompetition.sportId) {
      list = list.filter((t) => !t.sportId || t.sportId === selectedCompetition.sportId)
    }
    if (
      selectedCompetition.gender &&
      selectedCompetition.gender !== 'mixed'
    ) {
      list = list.filter((t) => !t.gender || t.gender === selectedCompetition.gender)
    }
    return list
  }, [teams, selectedCompetition])

  function handleCompetitionChange(nextCompId: string) {
    setCompetitionId(nextCompId)
    setIgnoreDuplicateFixture(false)
    const nextComp = competitions.find((c) => String(c.id) === String(nextCompId))
    if (!nextComp) return

    const validIds = new Set(
      teams
        .filter((t) => {
          if (nextComp.allowedTeamIds.size > 0 && !nextComp.allowedTeamIds.has(String(t.id))) {
            return false
          }
          if (nextComp.sportId && t.sportId && t.sportId !== nextComp.sportId) {
            return false
          }
          if (nextComp.gender && nextComp.gender !== 'mixed' && t.gender && t.gender !== nextComp.gender) {
            return false
          }
          return true
        })
        .map((t) => String(t.id)),
    )

    if (homeTeamId && !validIds.has(homeTeamId)) setHomeTeamId('')
    if (awayTeamId && !validIds.has(awayTeamId)) setAwayTeamId('')
  }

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
      if (data.match?.id) setCreatedMatchId(data.match.id)
      onCreated?.(data.match ?? {})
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
      setCreatedMatchId(candidate.id)
      onCreated?.({ id: candidate.id, label: candidate.title })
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
        padding: 20,
        border: '1px solid #2a4a3a',
        borderRadius: 26,
        background: '#0d1411',
        boxShadow: CARD_SHADOW,
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, color: '#ffffff', margin: 0 }}>
          Quick Fixture Importer
        </h3>
        <ImporterSourceBar
          resetSignal={resetSignal}
          isAdmin={isAdmin}
          mode="fixtures"
          onExtracted={(text) => setStatusMessage('Extracted: ' + text.slice(0, 140))}
        />
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 16,
        }}
      >
        <label style={LABEL_STYLE}>
          <span>Competition *</span>
          <select
            value={competitionId}
            onChange={(e) => handleCompetitionChange(e.target.value)}
            style={CONTROL_STYLE}
          >
            <option value="">-- Select competition --</option>
            {competitions.map((c) => (
              <option key={String(c.id)} value={String(c.id)}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <label style={LABEL_STYLE}>
          <span>Round / Gameweek</span>
          <input
            type="text"
            value={round}
            onChange={(e) => {
              setRound(e.target.value)
              setIgnoreDuplicateFixture(false)
            }}
            placeholder="e.g. Round 8 or Matchweek 1"
            style={CONTROL_STYLE}
          />
        </label>

        <label style={LABEL_STYLE}>
          <span>Home Team *</span>
          <select
            value={homeTeamId}
            onChange={(e) => {
              setHomeTeamId(e.target.value)
              setIgnoreDuplicateFixture(false)
            }}
            style={CONTROL_STYLE}
          >
            <option value="">
              {selectedCompetition
                ? eligibleTeams.length > 0
                  ? `-- ${selectedCompetition.label} teams --`
                  : '-- No teams assigned to competition --'
                : '-- Home team --'}
            </option>
            {eligibleTeams.map((t) => (
              <option key={String(t.id)} value={String(t.id)}>
                {t.label}
              </option>
            ))}
          </select>
        </label>

        <label style={LABEL_STYLE}>
          <span>Away Team *</span>
          <select
            value={awayTeamId}
            onChange={(e) => {
              setAwayTeamId(e.target.value)
              setIgnoreDuplicateFixture(false)
            }}
            style={CONTROL_STYLE}
          >
            <option value="">
              {selectedCompetition
                ? eligibleTeams.length > 0
                  ? `-- ${selectedCompetition.label} teams --`
                  : '-- No teams assigned to competition --'
                : '-- Away team --'}
            </option>
            {eligibleTeams.map((t) => (
              <option key={String(t.id)} value={String(t.id)}>
                {t.label}
              </option>
            ))}
          </select>
        </label>

        <label style={LABEL_STYLE}>
          <span>Kickoff *</span>
          <input
            type="datetime-local"
            value={kickoffLocal}
            onChange={(e) => {
              setKickoffLocal(e.target.value)
              setIgnoreDuplicateFixture(false)
            }}
            style={CONTROL_STYLE}
          />
        </label>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 20, alignItems: 'center', fontSize: 13, color: '#e2e8f0' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
            <input
              type="radio"
              name="stadiumMode"
              checked={stadiumMode === 'existing'}
              onChange={() => setStadiumMode('existing')}
            />
            Existing stadium
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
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
          <div style={{ maxWidth: 440 }}>
            <select
              value={stadiumId}
              onChange={(e) => setStadiumId(e.target.value)}
              style={CONTROL_STYLE}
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
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: 16,
            }}
          >
            <input
              type="text"
              value={stadiumName}
              onChange={(e) => {
                setStadiumName(e.target.value)
                setForceDistinctStadiumName(undefined)
              }}
              placeholder="Stadium name *"
              style={CONTROL_STYLE}
            />
            <input
              type="text"
              value={stadiumLocation}
              onChange={(e) => {
                setStadiumLocation(e.target.value)
                setForceDistinctStadiumName(undefined)
              }}
              placeholder="Location / Ward *"
              style={CONTROL_STYLE}
            />
            <input
              type="text"
              value={stadiumCounty}
              onChange={(e) => {
                setStadiumCounty(e.target.value)
                setForceDistinctStadiumName(undefined)
              }}
              placeholder="County *"
              style={CONTROL_STYLE}
            />
            <select
              value={stadiumOwnership}
              onChange={(e) => setStadiumOwnership(e.target.value as 'public' | 'private')}
              style={CONTROL_STYLE}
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
                style={CONTROL_STYLE}
              />
            )}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
        <button
          type="button"
          onClick={() => void submitFixture()}
          disabled={submitting || !competitionId || !homeTeamId || !awayTeamId || !kickoffLocal}
          style={{
            height: 40,
            padding: '0 20px',
            fontSize: 13,
            fontWeight: 600,
            borderRadius: 6,
            border: '1px solid #3b6650',
            background: '#1a2e22',
            color: '#83c68e',
            cursor: 'pointer',
          }}
        >
          {submitting ? 'Creating...' : 'Create Fixture'}
        </button>

        <button
          type="button"
          onClick={handleClear}
          style={{
            height: 40,
            padding: '0 16px',
            fontSize: 13,
            fontWeight: 600,
            borderRadius: 6,
            border: '1px solid #4a2a2a',
            background: '#1c1111',
            color: '#fca5a5',
            cursor: 'pointer',
          }}
        >
          Clear
        </button>

        {statusMessage && (
          <span
            style={{
              fontSize: 13,
              padding: '8px 12px',
              borderRadius: 6,
              background: isError ? '#2a1418' : '#1a2e22',
              color: isError ? '#fca5a5' : '#83c68e',
            }}
          >
            {statusMessage}
          </span>
        )}
      </div>

      {createdMatchId ? <QuickEventsImporter matchId={createdMatchId} isAdmin={isAdmin} /> : null}

      <DuplicateConflictModal
        conflict={conflict}
        onCancel={() => setConflict(null)}
        onUseExisting={handleUseExisting}
        onKeepBoth={handleKeepBoth}
      />
    </div>
  )
}
