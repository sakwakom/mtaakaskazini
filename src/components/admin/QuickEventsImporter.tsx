'use client'

import React, { useState } from 'react'
import { ImporterSourceBar } from './ImporterSourceBar'
import type { PreviewEventRow, RawImportedEvent } from '@/app/api/importer/events/route'

type Props = {
  matchId: string | number
  onApplied?: () => void
}

type EditableEventRow = {
  id: string
  side: 'home' | 'away'
  minute: string
  type: RawImportedEvent['type']
  player: string
  secondary: string
  playerRef?: string | number | null
  assistRef?: string | number | null
  offRef?: string | number | null
}

const MINI_INPUT: React.CSSProperties = {
  padding: '4px 8px',
  fontSize: 12,
  borderRadius: 4,
  border: '1px solid #2a4a3a',
  background: '#090e0c',
  color: '#e2e8f0',
}

function isNoiseLine(line: string): boolean {
  const s = line.trim()
  if (!s) return true
  if (
    /^(first half|second half|kick-?off|half-?time|full-?time|details|stats|line\s*ups?|table|match\s*info|preview|ft|ht)$/i.test(
      s,
    )
  ) {
    return true
  }
  if (/^\d+\s*[-–]\s*\d+$/.test(s)) return true
  if (
    /\b(?:mara\s+sugar|kenya\s+police|ulinzi\s+stars|afc\s+leopards|details\s+stats\s+line\s*ups?)\b/i.test(
      s,
    ) &&
    !/\b\d{1,3}\s*['’]?\b/.test(s)
  ) {
    return true
  }
  return false
}

function extractMinute(raw: string): number | null {
  const marked = raw.match(/\b(\d{1,3})\s*['’]\b/)
  if (marked) {
    const val = Number(marked[1])
    return val >= 1 && val <= 150 ? val : null
  }
  const m = raw.match(/\b(\d{1,3})\s*(?:min|m)\b/i)
  if (!m) return null
  const val = Number(m[1])
  return val >= 1 && val <= 150 ? val : null
}

function cleanPlayerName(raw: string): string {
  return raw
    .replace(
      /\b(goal|own-goal|og|penalty|pen|assist|ast|yellow|second-yellow|red|sub|for|on|in|home|away)\b/gi,
      ' ',
    )
    .replace(/\b\d{1,3}\s*(?:['’]|min|m)?\b/gi, ' ')
    .replace(/\b(?:wm|ml|ll|wl|4a)\b/gi, ' ')
    .replace(/[°()[\]{}•|<>→↑↓§«»~+*#"'.,:;]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function detectExplicitType(raw: string): RawImportedEvent['type'] | null {
  if (/\b(own-goal|own goal|\bog\b)\b/i.test(raw)) return 'own-goal'
  if (/\b(penalty|\bpen\b)\b/i.test(raw)) return 'penalty'
  if (/\b(assist|\bast\b)\b/i.test(raw)) return 'assist'
  if (/\bsecond-yellow\b/i.test(raw)) return 'second-yellow'
  if (/\bred\b/i.test(raw)) return 'red'
  if (/\byellow\b/i.test(raw)) return 'yellow'
  if (/\bsub\b/i.test(raw) || /[↓↑→]/.test(raw)) return 'sub'
  if (/\bgoal\b/i.test(raw)) return 'goal'
  return null
}

function parseEvents(text: string): RawImportedEvent[] {
  const trimmed = text.trim()
  if (!trimmed) return []
  if (trimmed.startsWith('[')) {
    const arr = JSON.parse(trimmed)
    return Array.isArray(arr) ? (arr as RawImportedEvent[]) : []
  }

  type Candidate = {
    side: 'home' | 'away'
    minute: number | null
    explicitType: RawImportedEvent['type'] | null
    player: string
    playerOff?: string
    isIncomingArrow: boolean
    isOutgoingArrow: boolean
  }

  const candidates: Candidate[] = []
  let activeSide: 'home' | 'away' = 'home'
  let carryMinute: number | null = null

  for (const rawLine of trimmed.split(/\r?\n/)) {
    let line = rawLine.trim()
    if (!line) continue

    let lineSide: 'home' | 'away' | null = null
    const bracketSide = line.match(/^\[(home|away)\]\s*(.*)$/i)
    if (bracketSide) {
      lineSide = bracketSide[1].toLowerCase() as 'home' | 'away'
      activeSide = lineSide
      line = bracketSide[2].trim()
    }

    if (isNoiseLine(line)) continue

    if (/^home$/i.test(line)) {
      activeSide = 'home'
      continue
    }
    if (/^away$/i.test(line)) {
      activeSide = 'away'
      continue
    }

    const sideMatch = line.match(/^(home|away)\b\s*(.*)$/i)
    const side: 'home' | 'away' = sideMatch
      ? (sideMatch[1].toLowerCase() as 'home' | 'away')
      : (lineSide ?? activeSide)
    const body = sideMatch ? sideMatch[2].trim() : line

    const explicitMin = extractMinute(body)
    if (explicitMin !== null) {
      carryMinute = explicitMin
    }
    const minute = explicitMin ?? carryMinute

    const explicitType = detectExplicitType(body)
    const isOutgoingArrow = /[↓]/.test(body)
    const isIncomingArrow = /[↑]/.test(body) || /^(?:for|on|in)\b/i.test(body)

    if (body.includes('->')) {
      const [left, right] = body.split('->')
      const pOff = cleanPlayerName(left)
      const pOn = cleanPlayerName(right)
      if (pOff && pOn) {
        candidates.push({
          side,
          minute,
          explicitType: 'sub',
          player: pOn,
          playerOff: pOff,
          isIncomingArrow: false,
          isOutgoingArrow: false,
        })
        continue
      }
    }

    const player = cleanPlayerName(body)
    if (!player || player.length < 2) continue

    candidates.push({
      side,
      minute,
      explicitType,
      player,
      isIncomingArrow,
      isOutgoingArrow,
    })
  }

  const out: RawImportedEvent[] = []
  for (const targetSide of ['home', 'away'] as const) {
    const sideList = candidates.filter((c) => c.side === targetSide)
    let idx = 0
    while (idx < sideList.length) {
      const cur = sideList[idx]
      const next = sideList[idx + 1]

      const canPairSub =
        cur.explicitType !== 'sub' &&
        !cur.explicitType &&
        next &&
        next.explicitType !== 'sub' &&
        !next.explicitType &&
        (cur.minute === next.minute ||
          next.minute === null ||
          cur.minute === null ||
          Math.abs((cur.minute ?? 0) - (next.minute ?? 0)) <= 1) &&
        (cur.isOutgoingArrow || next.isIncomingArrow || !cur.isOutgoingArrow)

      if (canPairSub && next) {
        out.push({
          side: targetSide,
          minute: cur.minute ?? next.minute,
          type: 'sub',
          player: next.player,
          playerOff: cur.player,
        })
        idx += 2
        continue
      }

      out.push({
        side: targetSide,
        minute: cur.minute,
        type: cur.explicitType ?? 'yellow',
        player: cur.player,
        playerOff: cur.playerOff,
      })
      idx += 1
    }
  }

  return out.sort((a, b) => {
    const ma = typeof a.minute === 'number' ? a.minute : Number.MAX_SAFE_INTEGER
    const mb = typeof b.minute === 'number' ? b.minute : Number.MAX_SAFE_INTEGER
    return ma - mb
  })
}

function toEditableRows(parsed: RawImportedEvent[]): EditableEventRow[] {
  return parsed.map((ev, i) => ({
    id: `ev-${i}-${ev.minute ?? 'x'}-${ev.type}`,
    side: ev.side,
    minute: ev.minute != null ? String(ev.minute) : '',
    type: ev.type,
    player: ev.player,
    secondary: ev.type === 'sub' ? (ev.playerOff ?? '') : (ev.assist ?? ''),
  }))
}

export function QuickEventsImporter({ matchId, onApplied }: Props) {
  const [rawText, setRawText] = useState('')
  const [rows, setRows] = useState<EditableEventRow[]>([])
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [isError, setIsError] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resetSignal, setResetSignal] = useState(0)
  const [expanded, setExpanded] = useState(false)

  function syncFromText(nextText: string) {
    setRawText(nextText)
    try {
      const parsed = parseEvents(nextText)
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
    setStatusMessage(null)
    setIsError(false)
    setResetSignal((n) => n + 1)
  }

  function updateRow(id: string, patch: Partial<EditableEventRow>) {
    setRows((prev) =>
      prev
        .map((r) => (r.id === id ? { ...r, ...patch } : r))
        .sort((a, b) => {
          const ma = a.minute.trim() === '' ? Number.MAX_SAFE_INTEGER : Number(a.minute)
          const mb = b.minute.trim() === '' ? Number.MAX_SAFE_INTEGER : Number(b.minute)
          return ma - mb
        }),
    )
  }

  function buildPayloadEvents(): RawImportedEvent[] {
    return rows
      .filter((r) => r.player.trim().length > 0)
      .map((r) => ({
        side: r.side,
        minute: r.minute.trim() === '' ? null : Number(r.minute),
        type: r.type,
        player: r.player.trim(),
        playerOff: r.type === 'sub' && r.secondary.trim() ? r.secondary.trim() : undefined,
        assist: r.type !== 'sub' && r.secondary.trim() ? r.secondary.trim() : undefined,
      }))
  }

  async function handlePreview() {
    setLoading(true)
    setStatusMessage(null)
    setIsError(false)
    try {
      const events = buildPayloadEvents()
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
      const serverRows: PreviewEventRow[] = Array.isArray(data.rows) ? data.rows : []
      setRows(
        serverRows.map((sr, i) => ({
          id: `srv-${i}-${sr.minute ?? 'x'}-${sr.type}`,
          side: sr.teamSide,
          minute: sr.minute != null ? String(sr.minute) : '',
          type: sr.type as RawImportedEvent['type'],
          player: sr.player,
          secondary: sr.type === 'sub' ? sr.playerOff : sr.assist,
          playerRef: sr.playerRef,
          assistRef: sr.assistRef,
          offRef: sr.offRef,
        })),
      )
      setStatusMessage(`Matched ${serverRows.length} chronological event row(s).`)
    } catch (err) {
      setIsError(true)
      setStatusMessage(err instanceof Error ? err.message : 'Network error during preview.')
    } finally {
      setLoading(false)
    }
  }

  async function handleApply() {
    setLoading(true)
    setStatusMessage(null)
    setIsError(false)
    try {
      const events = buildPayloadEvents()
      const res = await fetch('/api/importer/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action: 'apply', matchId, events }),
      })
      const data = await res.json()
      if (!res.ok) {
        setIsError(true)
        setStatusMessage(data.error || 'Failed to save events.')
        return
      }
      setStatusMessage(`Saved ${data.added ?? events.length} event(s) to match.`)
      onApplied?.()
    } catch (err) {
      setIsError(true)
      setStatusMessage(err instanceof Error ? err.message : 'Network error saving events.')
    } finally {
      setLoading(false)
    }
  }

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
        <button type="button" onClick={() => setExpanded((e) => !e)} style={{ background: 'transparent', border: 'none', color: '#e2e8f0', fontSize: 14, fontWeight: 700, cursor: 'pointer', padding: 0, textAlign: 'left' }}>{expanded ? '▾' : '▸'} Quick Match Events Importer</button>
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

      {expanded && (<> <ImporterSourceBar
        mode="events"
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
                <th style={{ padding: '6px 4px' }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid #1e362a' }}>
                  <td style={{ padding: '6px 4px' }}>
                    <select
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
                  <td style={{ padding: '6px 4px' }}>
                    <input
                      type="number"
                      min={1}
                      max={150}
                      value={r.minute}
                      onChange={(e) => updateRow(r.id, { minute: e.target.value })}
                      placeholder="Min"
                      style={{ ...MINI_INPUT, width: 64 }}
                    />
                  </td>
                  <td style={{ padding: '6px 4px' }}>
                    <select
                      value={r.type}
                      onChange={(e) =>
                        updateRow(r.id, { type: e.target.value as RawImportedEvent['type'] })
                      }
                      style={MINI_INPUT}
                    >
                      <option value="yellow">YELLOW</option>
                      <option value="second-yellow">SECOND-YELLOW</option>
                      <option value="red">RED</option>
                      <option value="goal">GOAL</option>
                      <option value="penalty">PENALTY</option>
                      <option value="own-goal">OWN-GOAL</option>
                      <option value="sub">SUB</option>
                    </select>
                  </td>
                  <td style={{ padding: '6px 4px' }}>
                    <input
                      type="text"
                      value={r.player}
                      onChange={(e) => updateRow(r.id, { player: e.target.value })}
                      placeholder="Player / On"
                      style={{ ...MINI_INPUT, width: 170 }}
                    />
                  </td>
                  <td style={{ padding: '6px 4px' }}>
                    <input
                      type="text"
                      value={r.secondary}
                      onChange={(e) => updateRow(r.id, { secondary: e.target.value })}
                      placeholder={r.type === 'sub' ? 'Player Off' : 'Assist'}
                      style={{ ...MINI_INPUT, width: 150 }}
                    />
                  </td>
                  <td style={{ padding: '6px 4px' }}>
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
              ))}
            </tbody>
          </table>

          <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={handleApply}
              disabled={loading || rows.length === 0}
              style={{ padding: '6px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
            >
              {loading ? 'Saving...' : 'Save Events to Match'}
            </button>
          </div>
        </div>
      )}
    </>)} 
    </div>
  )
}