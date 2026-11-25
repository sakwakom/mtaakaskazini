'use client'

import React, { useState } from 'react'
import { ImporterSourceBar } from './ImporterSourceBar'
import type { PreviewEventRow, RawImportedEvent } from '@/app/api/importer/events/route'

type Props = {
  matchId: string | number
  onApplied?: () => void
}

function parseEvents(text: string): RawImportedEvent[] {
  const trimmed = text.trim()
  if (!trimmed) return []
  if (trimmed.startsWith('[')) {
    const arr = JSON.parse(trimmed)
    return Array.isArray(arr) ? (arr as RawImportedEvent[]) : []
  }

  const out: RawImportedEvent[] = []
  for (const raw of trimmed.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const m = line.match(
      /^(home|away)\s+(\d{1,3})'?\s+(goal|own-goal|penalty|assist|yellow|second-yellow|red|sub)\s+(.+)$/i,
    )
    if (!m) continue
    const side = m[1].toLowerCase() as 'home' | 'away'
    const minute = Number(m[2])
    const type = m[3].toLowerCase() as RawImportedEvent['type']
    const rest = m[4].trim()
    if (type === 'sub' && rest.includes('->')) {
      const [offName, onName] = rest.split('->').map((s) => s.trim())
      out.push({ side, minute, type, player: onName, playerOff: offName })
    } else {
      out.push({ side, minute, type, player: rest })
    }
  }
  return out
}

export function QuickEventsImporter({ matchId, onApplied }: Props) {
  const [rawText, setRawText] = useState('')
  const [rows, setRows] = useState<PreviewEventRow[]>([])
  const [replaceExisting, setReplaceExisting] = useState(false)
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [isErr, setIsErr] = useState(false)

  async function previewEvents(override?: string) {
    const src = override ?? rawText
    setLoading(true)
    setMsg(null)
    setIsErr(false)
    try {
      const events = parseEvents(src)
      if (!events.length) {
        setIsErr(true)
        setMsg("No events parsed. Use lines like: home 67' goal Lawrence Ouma")
        return
      }
      const res = await fetch('/api/importer/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action: 'preview', matchId, events }),
      })
      const data = await res.json()
      if (!res.ok) {
        setIsErr(true)
        setMsg(data.error || 'Preview failed.')
        return
      }
      setRows(data.rows ?? [])
    } catch (err) {
      setIsErr(true)
      setMsg(err instanceof Error ? err.message : 'Preview error.')
    } finally {
      setLoading(false)
    }
  }

  async function applyEvents() {
    setLoading(true)
    setMsg(null)
    setIsErr(false)
    try {
      const res = await fetch('/api/importer/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action: 'apply', matchId, rows, replaceExisting }),
      })
      const data = await res.json()
      if (!res.ok) {
        setIsErr(true)
        setMsg(data.error || 'Save failed.')
        return
      }
      setMsg(`Saved ${data.count ?? rows.length} events (Match total: ${data.totalEvents ?? 0}).`)
      onApplied?.()
    } catch (err) {
      setIsErr(true)
      setMsg(err instanceof Error ? err.message : 'Save error.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        padding: 14,
        marginTop: 12,
        border: '1px solid #2a4a3a',
        borderRadius: 8,
        background: '#0d1411',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <strong style={{ fontSize: 14 }}>Quick Match Events Importer</strong>
        <button
          type="button"
          onClick={() => void previewEvents()}
          disabled={loading || !rawText.trim()}
          style={{ padding: '5px 12px', fontSize: 12, cursor: 'pointer' }}
        >
          {loading ? 'Working...' : 'Preview Events'}
        </button>
      </div>

      <ImporterSourceBar
        mode="events"
        onExtracted={(text) => {
          setRawText(text)
          void previewEvents(text)
        }}
      />

      <textarea
        rows={6}
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
        placeholder={`Paste events or JSON (assists pair into the goal's secondary assist field even when minutes differ):\nhome 67' goal Lawrence Ouma\nhome 68' assist William Wadri`}
        style={{
          width: '100%',
          marginTop: 8,
          padding: 8,
          fontFamily: 'monospace',
          fontSize: 12,
          borderRadius: 6,
          border: '1px solid #2a4a3a',
        }}
      />

      {msg && (
        <div
          style={{
            marginTop: 8,
            padding: 8,
            borderRadius: 6,
            background: isErr ? '#2a1418' : '#1a2e22',
            color: isErr ? '#fca5a5' : '#83c68e',
            fontSize: 12,
          }}
        >
          {msg}
        </div>
      )}

      {rows.length > 0 && (
        <div style={{ marginTop: 12, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid #2a4a3a' }}>
                <th style={{ padding: '6px 4px' }}>Side</th>
                <th style={{ padding: '6px 4px' }}>Min</th>
                <th style={{ padding: '6px 4px' }}>Type</th>
                <th style={{ padding: '6px 4px' }}>Player</th>
                <th style={{ padding: '6px 4px' }}>Secondary (Assist / Off)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #1e362a' }}>
                  <td style={{ padding: '6px 4px' }}>{r.teamSide}</td>
                  <td style={{ padding: '6px 4px' }}>{r.minute != null ? `${r.minute}'` : '-'}</td>
                  <td style={{ padding: '6px 4px' }}>{r.type}</td>
                  <td style={{ padding: '6px 4px' }}>{r.player}</td>
                  <td style={{ padding: '6px 4px' }}>
                    {r.type === 'sub'
                      ? r.playerOff
                        ? `Off: ${r.playerOff}`
                        : '-'
                      : r.assist
                        ? `Assist: ${r.assist}`
                        : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ marginTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
              <input
                type="checkbox"
                checked={replaceExisting}
                onChange={(e) => setReplaceExisting(e.target.checked)}
              />
              Replace existing events instead of appending
            </label>
            <button
              type="button"
              onClick={() => void applyEvents()}
              disabled={loading}
              style={{ padding: '6px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
            >
              {loading ? 'Saving...' : `Commit ${rows.length} Events`}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}