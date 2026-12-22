'use client'

import React, { useMemo, useState } from 'react'
import { ImporterSourceBar } from './ImporterSourceBar'
import {
  MAX_EVENT_MINUTE,
  MIN_EVENT_MINUTE,
  isValidEventMinute,
} from '@/lib/importer/constants'
import {
  parseRawEventsText,
  selectableEventTypesForSport,
  type ImportedEventType,
  type PreviewEventRow,
  type RawImportedEvent,
} from '@/lib/importer/events'

type Props = {
  matchId: string | number
  sportSlug?: string
  isAdmin?: boolean
  onApplied?: () => void
}

type EditableEventRow = {
  id: string
  side: 'home' | 'away'
  minute: string
  type: ImportedEventType
  player: string
  secondary: string
  playerRef?: string | number | null
  assistRef?: string | number | null
  offRef?: string | number | null
  isDuplicate?: boolean
  errors?: string[]
  warnings?: string[]
  previewed?: boolean
}

const MINI_INPUT: React.CSSProperties = {
  padding: '4px 8px',
  fontSize: 12,
  borderRadius: 4,
  border: '1px solid #2a4a3a',
  background: '#090e0c',
  color: '#e2e8f0',
}

function toEditableRows(parsed: RawImportedEvent[]): EditableEventRow[] {
  return parsed.map((ev, i) => ({
    id: `ev-${i}-${ev.minute ?? 'x'}-${ev.type}`,
    side: ev.side,
    minute: ev.minute != null ? String(ev.minute) : '',
    type: ev.type,
    player: ev.player,
    secondary: ev.type === 'sub' ? (ev.playerOff ?? '') : (ev.assist ?? ''),
    previewed: false,
  }))
}

function parseMinuteField(raw: string): { value: number | null; error?: string } {
  const trimmed = raw.trim()
  if (trimmed === '') return { value: null }
  const n = Number(trimmed)
  if (!isValidEventMinute(n)) {
    return {
      value: null,
      error: `Minute "${trimmed}" must be a whole number between ${MIN_EVENT_MINUTE} and ${MAX_EVENT_MINUTE}.`,
    }
  }
  return { value: n }
}

function RefBadge({
  label,
  hasText,
  refId,
}: {
  label: string
  hasText: boolean
  refId?: string | number | null
}) {
  if (!hasText) return null
  const matched = refId != null && String(refId) !== ''
  return (
    <span
      style={{
        display: 'inline-block',
        marginTop: 2,
        fontSize: 10,
        fontWeight: 600,
        padding: '1px 5px',
        borderRadius: 4,
        background: matched ? '#1a2e22' : '#292111',
        color: matched ? '#83c68e' : '#fcd34d',
      }}
    >
      {matched ? `${label}: matched` : `${label}: unmatched`}
    </span>
  )
}

export function QuickEventsImporter({
  matchId,
  sportSlug: initialSportSlug = '',
  isAdmin = false,
  onApplied,
}: Props) {
  const [rawText, setRawText] = useState('')
  const [rows, setRows] = useState<EditableEventRow[]>([])
  const [sportSlug, setSportSlug] = useState(initialSportSlug)
  const [blockingErrors, setBlockingErrors] = useState<string[]>([])
  const [warnings, setWarnings] = useState<string[]>([])
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [isError, setIsError] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resetSignal, setResetSignal] = useState(0)
  const [expanded, setExpanded] = useState(false)

  const effectiveSportSlug = sportSlug || initialSportSlug || 'football'
  const eventTypeOptions = useMemo(
    () => selectableEventTypesForSport(effectiveSportSlug),
    [effectiveSportSlug],
  )

  function syncFromText(nextText: string) {
    setRawText(nextText)
    setBlockingErrors([])
    setWarnings([])
    try {
      const parsed = parseRawEventsText(nextText)
      setRows(toEditableRows(parsed))
      setIsError(false)
      setStatusMessage(null)
    } catch (err) {
      setIsError(true)
      setStatusMessage(err instanceof Error ? err.message : 'Could not parse events.')
    }
  }

  function handleClear() {
    setRawText('')
    setRows([])
    setBlockingErrors([])
    setWarnings([])
    setStatusMessage(null)
    setIsError(false)
    setResetSignal((n) => n + 1)
  }

  function updateRow(id: string, patch: Partial<EditableEventRow>) {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r
        const changedIdentity =
          patch.player !== undefined ||
          patch.secondary !== undefined ||
          patch.side !== undefined ||
          patch.type !== undefined
        return {
          ...r,
          ...patch,
          ...(changedIdentity
            ? {
                playerRef: patch.player !== undefined || patch.side !== undefined ? null : r.playerRef,
                assistRef:
                  patch.secondary !== undefined || patch.side !== undefined || patch.type !== undefined
                    ? null
                    : r.assistRef,
                offRef:
                  patch.secondary !== undefined || patch.side !== undefined || patch.type !== undefined
                    ? null
                    : r.offRef,
                previewed: false,
                isDuplicate: false,
                errors: [],
              }
            : { errors: [] }),
        }
      }),
    )
    setBlockingErrors([])
  }

  function buildValidatedPayload(): {
    events: RawImportedEvent[]
    minuteErrors: string[]
  } {
    const minuteErrors: string[] = []
    const events: RawImportedEvent[] = []

    rows.forEach((r, idx) => {
      if (!r.player.trim()) return
      const min = parseMinuteField(r.minute)
      if (min.error) {
        minuteErrors.push(`Event #${idx + 1} (${r.player}): ${min.error}`)
        return
      }
      events.push({
        side: r.side,
        minute: min.value,
        type: r.type,
        player: r.player.trim(),
        playerOff: r.type === 'sub' && r.secondary.trim() ? r.secondary.trim() : undefined,
        assist: r.type !== 'sub' && r.secondary.trim() ? r.secondary.trim() : undefined,
      })
    })

    return { events, minuteErrors }
  }

  const clientMinuteErrors = useMemo(() => {
    const errs: string[] = []
    rows.forEach((r, idx) => {
      const m = parseMinuteField(r.minute)
      if (m.error) errs.push(`Row #${idx + 1}: ${m.error}`)
    })
    return errs
  }, [rows])

  async function handlePreview() {
    const { events, minuteErrors } = buildValidatedPayload()
    if (minuteErrors.length > 0) {
      setIsError(true)
      setBlockingErrors(minuteErrors)
      setStatusMessage('Fix invalid minute values before previewing.')
      return
    }

    setExpanded(true)
    setLoading(true)
    setStatusMessage(null)
    setIsError(false)
    setBlockingErrors([])
    setWarnings([])
    try {
      const res = await fetch('/api/importer/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action: 'preview', matchId, events }),
      })
      const data = await res.json()
      if (!res.ok) {
        setIsError(true)
        setStatusMessage(data.error || 'Preview failed.')
        return
      }
      if (typeof data.sportSlug === 'string' && data.sportSlug) {
        setSportSlug(data.sportSlug)
      }
      const serverRows: PreviewEventRow[] = Array.isArray(data.rows) ? data.rows : []
      setRows(
        serverRows.map((sr, i) => ({
          id: `srv-${i}-${sr.minute ?? 'x'}-${sr.type}`,
          side: sr.teamSide,
          minute: sr.minute != null ? String(sr.minute) : '',
          type: sr.type as ImportedEventType,
          player: sr.player,
          secondary: sr.type === 'sub' ? sr.playerOff : sr.assist,
          playerRef: sr.playerRef,
          assistRef: sr.assistRef,
          offRef: sr.offRef,
          isDuplicate: Boolean(sr.isDuplicate),
          errors: sr.errors ?? [],
          warnings: sr.warnings ?? [],
          previewed: true,
        })),
      )
      setBlockingErrors(Array.isArray(data.blockingErrors) ? data.blockingErrors : [])
      setWarnings(Array.isArray(data.warnings) ? data.warnings : [])
      const dupCount = serverRows.filter((sr) => sr.isDuplicate).length
      setStatusMessage(
        `Matched ${serverRows.length} event row(s)${dupCount > 0 ? ` (${dupCount} duplicate will be skipped)` : ''}.`,
      )
    } catch (err) {
      setIsError(true)
      setStatusMessage(err instanceof Error ? err.message : 'Network error during preview.')
    } finally {
      setLoading(false)
    }
  }

  async function handleApply() {
    const { events, minuteErrors } = buildValidatedPayload()
    if (minuteErrors.length > 0) {
      setIsError(true)
      setBlockingErrors(minuteErrors)
      setStatusMessage('Fix invalid minute values before saving.')
      return
    }

    setLoading(true)
    setStatusMessage(null)
    setIsError(false)
    try {
      const res = await fetch('/api/importer/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action: 'apply', matchId, events }),
      })
      const data = await res.json()
      if (!res.ok) {
        setIsError(true)
        setBlockingErrors(Array.isArray(data.blockingErrors) ? data.blockingErrors : [])
        setStatusMessage(data.error || 'Failed to save events.')
        return
      }
      setBlockingErrors([])
      setWarnings(Array.isArray(data.warnings) ? data.warnings : [])
      const skipped = Number(data.skippedDuplicates ?? 0)
      setStatusMessage(
        `Saved ${data.added ?? 0} event(s) to match${skipped > 0 ? ` (${skipped} duplicate skipped)` : ''}.`,
      )
      onApplied?.()
    } catch (err) {
      setIsError(true)
      setStatusMessage(err instanceof Error ? err.message : 'Network error saving events.')
    } finally {
      setLoading(false)
    }
  }

  const allBlockingErrors =
    blockingErrors.length > 0 ? blockingErrors : clientMinuteErrors

  return (
    <div
      style={{
        padding: 14,
        border: '1px solid #2a4a3a',
        borderRadius: 8,
        background: '#0d1411',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          marginBottom: 10,
        }}
      >
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#e2e8f0',
            fontSize: 14,
            fontWeight: 700,
            cursor: 'pointer',
            padding: 0,
            textAlign: 'left',
          }}
        >
          {`${expanded ? '\u25be' : '\u25b8'} Quick Match Events Importer`}
        </button>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button
            type="button"
            onClick={handleClear}
            style={{
              padding: '5px 12px',
              fontSize: 12,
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
          <button
            type="button"
            onClick={handlePreview}
            disabled={loading || rows.length === 0}
            style={{ padding: '5px 12px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
          >
            {loading ? 'Working...' : 'Preview Events'}
          </button>
        </div>
      </div>

      {expanded && (
        <>
          <ImporterSourceBar
            mode="events"
            isAdmin={isAdmin}
            resetSignal={resetSignal}
            onExtracted={(text) => syncFromText(text)}
          />

          <textarea
            rows={6}
            value={rawText}
            onChange={(e) => syncFromText(e.target.value)}
            placeholder={`Paste or upload match events (e.g. "48' Drona Openda yellow", "[away] 70' Yves Junior Koutiama -> Oliver Auka Machaka")`}
            style={{
              width: '100%',
              marginTop: 10,
              padding: 8,
              fontFamily: 'monospace',
              fontSize: 12,
              borderRadius: 6,
              border: '1px solid #2a4a3a',
            }}
          />

          {statusMessage && (
            <div
              style={{
                marginTop: 10,
                padding: 8,
                borderRadius: 6,
                background: isError ? '#2a1418' : '#1a2e22',
                color: isError ? '#fca5a5' : '#83c68e',
                fontSize: 12,
              }}
            >
              {statusMessage}
            </div>
          )}

          {allBlockingErrors.length > 0 && (
            <div
              style={{
                marginTop: 10,
                padding: 8,
                borderRadius: 6,
                background: '#2a1418',
                color: '#fca5a5',
                fontSize: 12,
              }}
            >
              {allBlockingErrors.map((e, i) => (
                <div key={i}>{`\u2022 ${e}`}</div>
              ))}
            </div>
          )}

          {warnings.length > 0 && (
            <div
              style={{
                marginTop: 10,
                padding: 8,
                borderRadius: 6,
                background: '#292111',
                color: '#fcd34d',
                fontSize: 12,
              }}
            >
              {warnings.map((w, i) => (
                <div key={i}>{`\u2022 ${w}`}</div>
              ))}
            </div>
          )}

          {rows.length > 0 && (
            <div style={{ marginTop: 12, overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid #2a4a3a' }}>
                    <th style={{ padding: '6px 4px' }}>SIDE</th>
                    <th style={{ padding: '6px 4px' }}>MIN</th>
                    <th style={{ padding: '6px 4px' }}>TYPE</th>
                    <th style={{ padding: '6px 4px' }}>PLAYER</th>
                    <th style={{ padding: '6px 4px' }}>SECONDARY (ASSIST / OFF)</th>
                    <th style={{ padding: '6px 4px' }}>STATUS</th>
                    <th style={{ padding: '6px 4px' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const rowOptions = eventTypeOptions.includes(r.type)
                      ? eventTypeOptions
                      : [r.type, ...eventTypeOptions]
                    const hasRowError = (r.errors?.length ?? 0) > 0 || Boolean(parseMinuteField(r.minute).error)
                    return (
                      <tr
                        key={r.id}
                        style={{
                          borderBottom: '1px solid #1e362a',
                          background: hasRowError
                            ? 'rgba(239, 68, 68, 0.14)'
                            : r.isDuplicate
                              ? 'rgba(252, 211, 77, 0.10)'
                              : undefined,
                        }}
                      >
                        <td style={{ padding: '6px 4px', verticalAlign: 'top' }}>
                          <select
                            aria-label="Event side"
                            value={r.side}
                            onChange={(e) =>
                              updateRow(r.id, { side: e.target.value as 'home' | 'away' })
                            }
                            style={MINI_INPUT}
                          >
                            <option value="home">HOME</option>
                            <option value="away">AWAY</option>
                          </select>
                        </td>
                        <td style={{ padding: '6px 4px', verticalAlign: 'top' }}>
                          <input
                            aria-label="Event minute"
                            type="number"
                            min={MIN_EVENT_MINUTE}
                            max={MAX_EVENT_MINUTE}
                            step={1}
                            value={r.minute}
                            onChange={(e) => updateRow(r.id, { minute: e.target.value })}
                            placeholder="Min"
                            style={{ ...MINI_INPUT, width: 64 }}
                          />
                        </td>
                        <td style={{ padding: '6px 4px', verticalAlign: 'top' }}>
                          <select
                            aria-label="Event type"
                            value={r.type}
                            onChange={(e) =>
                              updateRow(r.id, { type: e.target.value as ImportedEventType })
                            }
                            style={MINI_INPUT}
                          >
                            {rowOptions.map((t) => (
                              <option key={t} value={t}>
                                {t.toUpperCase()}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td style={{ padding: '6px 4px', verticalAlign: 'top' }}>
                          <input
                            aria-label="Event player"
                            type="text"
                            value={r.player}
                            onChange={(e) => updateRow(r.id, { player: e.target.value })}
                            placeholder="Player / On"
                            style={{ ...MINI_INPUT, width: 165 }}
                          />
                          {r.previewed && (
                            <div>
                              <RefBadge
                                label="Player"
                                hasText={Boolean(r.player.trim())}
                                refId={r.playerRef}
                              />
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '6px 4px', verticalAlign: 'top' }}>
                          <input
                            aria-label={r.type === 'sub' ? 'Player coming off' : 'Assist player'}
                            type="text"
                            value={r.secondary}
                            onChange={(e) => updateRow(r.id, { secondary: e.target.value })}
                            placeholder={r.type === 'sub' ? 'Player Off' : 'Assist'}
                            style={{ ...MINI_INPUT, width: 150 }}
                          />
                          {r.previewed && (
                            <div>
                              <RefBadge
                                label={r.type === 'sub' ? 'Off' : 'Assist'}
                                hasText={Boolean(r.secondary.trim())}
                                refId={r.type === 'sub' ? r.offRef : r.assistRef}
                              />
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '6px 4px', verticalAlign: 'top' }}>
                          {hasRowError ? (
                            <span style={{ color: '#fca5a5', fontWeight: 600 }}>error</span>
                          ) : r.isDuplicate ? (
                            <span style={{ color: '#fcd34d', fontWeight: 600 }}>duplicate</span>
                          ) : r.previewed ? (
                            <span style={{ color: '#83c68e', fontWeight: 600 }}>ready</span>
                          ) : (
                            <span style={{ color: '#9fb3a8' }}>draft</span>
                          )}
                        </td>
                        <td style={{ padding: '6px 4px', verticalAlign: 'top' }}>
                          <button
                            type="button"
                            onClick={() => setRows((prev) => prev.filter((x) => x.id !== r.id))}
                            style={{
                              padding: '4px 8px',
                              fontSize: 11,
                              borderRadius: 4,
                              border: '1px solid #4a2a2a',
                              background: '#1c1111',
                              color: '#fca5a5',
                              cursor: 'pointer',
                            }}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>

              <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={handleApply}
                  disabled={loading || rows.length === 0 || allBlockingErrors.length > 0}
                  style={{ padding: '6px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                >
                  {loading ? 'Saving...' : 'Save Events to Match'}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
