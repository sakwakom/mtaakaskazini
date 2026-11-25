'use client'

import React, { useState } from 'react'
import { DuplicateConflictModal } from './DuplicateConflictModal'
import { ImporterSourceBar } from './ImporterSourceBar'
import type { DuplicateConflictPayload, ResolvedRow } from '@/lib/importer/types'

export type LineupApplyResult = {
  lineupId?: string | number
  revision?: number
  sequenceNumber?: number
  idempotentReplay?: boolean
  ledger?: {
    parsed: number
    created: number
    updated: number
    unchanged: number
    rejected: number
  }
}

type Props = {
  matchId: string | number
  defaultSide?: 'home' | 'away'
  onApplied?: (result: LineupApplyResult) => void
}

export function QuickLineupImporter({ matchId, defaultSide = 'home', onApplied }: Props) {
  const [side, setSide] = useState<'home' | 'away'>(defaultSide)
  const [prevDefaultSide, setPrevDefaultSide] = useState<'home' | 'away'>(defaultSide)
  const [rawText, setRawText] = useState('')
  const [rows, setRows] = useState<ResolvedRow[]>([])
  const [blockingErrors, setBlockingErrors] = useState<string[]>([])
  const [warnings, setWarnings] = useState<string[]>([])
  const [canMarkComplete, setCanMarkComplete] = useState(false)
  const [markComplete, setMarkComplete] = useState(false)
  const [revision, setRevision] = useState<number | null>(null)
  const [conflict, setConflict] = useState<DuplicateConflictPayload | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [isErrorMessage, setIsErrorMessage] = useState(false)
  const [loading, setLoading] = useState(false)

  if (defaultSide !== prevDefaultSide) {
    setPrevDefaultSide(defaultSide)
    setSide(defaultSide)
  }

  async function handlePreview() {
    setLoading(true)
    setStatusMessage(null)
    setIsErrorMessage(false)
    try {
      const res = await fetch('/api/importer/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ matchId, side, rawText }),
      })
      const data = await res.json()
      if (!res.ok) {
        setIsErrorMessage(true)
        setStatusMessage(data.error || 'Preview failed.')
        return
      }
      const nextCanComplete = Boolean(data.canMarkComplete)
      setRows(data.rows ?? [])
      setBlockingErrors(data.blockingErrors ?? [])
      setWarnings(data.warnings ?? [])
      setCanMarkComplete(nextCanComplete)
      setRevision(data.existingLineup?.revision ?? null)
      setMarkComplete(nextCanComplete && Boolean(data.existingLineup?.complete))
    } catch (err) {
      setIsErrorMessage(true)
      setStatusMessage(err instanceof Error ? err.message : 'Network error during preview.')
    } finally {
      setLoading(false)
    }
  }

  function updateRow(rowIndex: number, patch: Partial<ResolvedRow>) {
    setRows((prev) => prev.map((r) => (r.rowIndex === rowIndex ? { ...r, ...patch } : r)))
  }

  async function handleApply(extra: { confirmReplaceExisting?: boolean } = {}) {
    setLoading(true)
    setStatusMessage(null)
    setIsErrorMessage(false)
    try {
      const res = await fetch('/api/importer/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          matchId,
          side,
          rawInput: rawText,
          rows,
          markComplete: canMarkComplete && markComplete,
          expectedRevision: revision,
          confirmReplaceExisting: extra.confirmReplaceExisting ?? false,
        }),
      })
      const data = await res.json()
      if (res.status === 409 && data.conflict) {
        setConflict(data.conflict)
        return
      }
      if (!res.ok) {
        setIsErrorMessage(true)
        setStatusMessage(data.error || 'Import failed.')
        return
      }
      setConflict(null)
      if (typeof data.revision === 'number') {
        setRevision(data.revision)
      }
      setStatusMessage(
        data.idempotentReplay
          ? `Idempotent replay: Audit #${data.sequenceNumber} already committed.`
          : `Committed Audit #${data.sequenceNumber} (Created: ${data.ledger?.created ?? 0}, Updated: ${data.ledger?.updated ?? 0}, Unchanged: ${data.ledger?.unchanged ?? 0}, Rejected: ${data.ledger?.rejected ?? 0}).`,
      )
      onApplied?.(data)
    } catch (err) {
      setIsErrorMessage(true)
      setStatusMessage(err instanceof Error ? err.message : 'Network error during commit.')
    } finally {
      setLoading(false)
    }
  }

  const unresolvedCount = rows.filter((r) => !r.selectedPlayerId && !r.approvedCreate).length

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
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
      >
        <strong style={{ fontSize: 14 }}>Quick Team Sheet Importer</strong>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select
            value={side}
            onChange={(e) => setSide(e.target.value as 'home' | 'away')}
            style={{ padding: '4px 8px', fontSize: 12 }}
          >
            <option value="home">Home</option>
            <option value="away">Away</option>
          </select>
          <button
            type="button"
            onClick={handlePreview}
            disabled={loading || !rawText.trim()}
            style={{ padding: '5px 12px', fontSize: 12, cursor: 'pointer' }}
          >
            {loading ? 'Working...' : 'Preview & Match'}
          </button>
        </div>
      </div>

      <ImporterSourceBar mode="lineup" onExtracted={(text) => setRawText(text)} />

      <textarea
        rows={8}
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
        placeholder={`Paste team sheet (e.g. "23. Ikaara", "13 Evans Onyango (C)", "Substitutes: ...")`}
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
            background: isErrorMessage ? '#2a1418' : '#1a2e22',
            color: isErrorMessage ? '#fca5a5' : '#83c68e',
            fontSize: 12,
          }}
        >
          {statusMessage}
        </div>
      )}

      {blockingErrors.length > 0 && (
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
          {blockingErrors.map((e, i) => (
            <div key={i}>• {e}</div>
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
            <div key={i}>• {w}</div>
          ))}
        </div>
      )}

      {rows.length > 0 && (
        <div style={{ marginTop: 12, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid #2a4a3a' }}>
                <th style={{ padding: '6px 4px' }}>#</th>
                <th style={{ padding: '6px 4px' }}>Section</th>
                <th style={{ padding: '6px 4px' }}>Shirt</th>
                <th style={{ padding: '6px 4px' }}>Parsed Name</th>
                <th style={{ padding: '6px 4px' }}>Role</th>
                <th style={{ padding: '6px 4px' }}>Status</th>
                <th style={{ padding: '6px 4px' }}>Resolution</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const isUnresolved = !r.selectedPlayerId && !r.approvedCreate
                return (
                  <tr
                    key={r.rowIndex}
                    style={{
                      borderBottom: '1px solid #1e362a',
                      background: isUnresolved ? 'rgba(252, 211, 77, 0.14)' : undefined,
                    }}
                  >
                    <td style={{ padding: '6px 4px' }}>{r.rowIndex}</td>
                    <td style={{ padding: '6px 4px' }}>{r.section}</td>
                    <td style={{ padding: '6px 4px' }}>{r.shirtNumber ?? '—'}</td>
                    <td style={{ padding: '6px 4px' }}>{r.rawName}</td>
                    <td style={{ padding: '6px 4px' }}>
                      {r.positionHint === 'GK' ? 'GK ' : ''}
                      {r.role !== 'none' ? `(${r.role})` : r.positionHint !== 'GK' ? '—' : ''}
                    </td>
                    <td style={{ padding: '6px 4px' }}>{r.status}</td>
                    <td style={{ padding: '6px 4px' }}>
                      <div
                        style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}
                      >
                        {r.candidates.length > 0 && (
                          <select
                            value={r.selectedPlayerId ? String(r.selectedPlayerId) : ''}
                            onChange={(e) =>
                              updateRow(r.rowIndex, {
                                selectedPlayerId: e.target.value || null,
                                approvedCreate: false,
                              })
                            }
                            style={{ fontSize: 12, padding: '3px 6px' }}
                          >
                            <option value="">-- Select candidate --</option>
                            {r.candidates.map((c) => (
                              <option key={String(c.playerId)} value={String(c.playerId)}>
                                {c.displayLabel} ({c.teamName}, {c.matchReason})
                              </option>
                            ))}
                          </select>
                        )}
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <input
                            type="checkbox"
                            checked={r.approvedCreate}
                            onChange={(e) =>
                              updateRow(r.rowIndex, {
                                approvedCreate: e.target.checked,
                                selectedPlayerId: e.target.checked ? null : r.selectedPlayerId,
                              })
                            }
                          />
                          {r.candidates.length > 0
                            ? 'Or create new player'
                            : 'Approve new squad player'}
                        </label>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          <div
            style={{
              marginTop: 12,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
              <input
                type="checkbox"
                checked={markComplete}
                disabled={!canMarkComplete}
                onChange={(e) => setMarkComplete(e.target.checked)}
              />
              Mark team sheet complete {!canMarkComplete ? '(resolve errors first)' : ''}
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {unresolvedCount > 0 && (
                <span style={{ fontSize: 12, color: '#fcd34d' }}>
                  {unresolvedCount} unresolved row{unresolvedCount === 1 ? '' : 's'}
                </span>
              )}
              <button
                type="button"
                onClick={() => handleApply()}
                disabled={loading || unresolvedCount > 0}
                style={{ padding: '6px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                {loading ? 'Applying...' : 'Commit Lineup'}
              </button>
            </div>
          </div>
        </div>
      )}

      <DuplicateConflictModal
        conflict={conflict}
        onCancel={() => setConflict(null)}
        onUseExisting={() => {
          const code = conflict?.code
          setConflict(null)
          if (code === 'EXISTING_LINEUP_CONFIRM') {
            void handleApply({ confirmReplaceExisting: true })
          } else if (code === 'CONCURRENT_MODIFICATION') {
            void handlePreview()
          }
        }}
        onKeepBoth={() => {
          const code = conflict?.code
          setConflict(null)
          if (code === 'EXISTING_LINEUP_CONFIRM') {
            void handleApply({ confirmReplaceExisting: true })
          }
        }}
      />
    </div>
  )
}
