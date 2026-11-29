import React from 'react'
import Link from 'next/link'
import type { Payload } from 'payload'

function nameOf(v: unknown): string {
  if (v && typeof v === 'object' && 'name' in (v as Record<string, unknown>)) {
    const n = (v as { name?: unknown }).name
    if (n) return String(n)
  }
  return '?'
}
function timeOf(iso?: string): string {
  if (!iso) return '--'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '--'
  return d.toLocaleTimeString('en-GB', { timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit', hour12: false })
}
function scoreOf(v: number | null | undefined): string { return v === null || v === undefined ? '–' : String(v) }

export default async function LiveNow({ payload }: { payload: Payload }) {
  const res = await payload.find({
    collection: 'matches', where: { status: { in: ['live', 'halftime'] } }, sort: 'kickoff', limit: 30, depth: 1, overrideAccess: true,
  })
  const rows = res.docs as any[]
  if (rows.length === 0) return <p style={{ margin: 0, fontSize: 13, opacity: 0.7 }}>No matches live right now.</p>

  const thStyle: React.CSSProperties = { textAlign: 'left', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1, padding: '6px 8px', opacity: 0.7, borderBottom: '1px solid var(--theme-elevation-150, #2a4a3a)' }
  const tdStyle: React.CSSProperties = { padding: '8px', fontSize: 13, borderBottom: '1px solid var(--theme-elevation-100, #1a2e22)', verticalAlign: 'middle' }
  const pill: React.CSSProperties = { display: 'inline-block', fontSize: 10, padding: '2px 6px', borderRadius: 4, textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600, background: '#c4342b', color: '#fff' }

  return (
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr><th style={thStyle}>Kickoff</th><th style={thStyle}>Competition</th><th style={thStyle}>Match</th><th style={thStyle}>Score</th><th style={thStyle}>Status</th><th style={thStyle}></th></tr>
      </thead>
      <tbody>
        {rows.map((m) => (
          <tr key={String(m.id)}>
            <td style={{ ...tdStyle, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>{timeOf(m.kickoff)}</td>
            <td style={tdStyle}>{nameOf(m.competition)}</td>
            <td style={tdStyle}>{nameOf(m.homeTeam)} <span style={{ opacity: 0.5 }}>vs</span> {nameOf(m.awayTeam)}</td>
            <td style={{ ...tdStyle, fontFamily: 'monospace', fontWeight: 700, whiteSpace: 'nowrap' }}>{scoreOf(m.homeScore)} – {scoreOf(m.awayScore)}</td>
            <td style={tdStyle}><span style={pill}>{m.status ?? 'live'}</span></td>
            <td style={{ ...tdStyle, textAlign: 'right' }}><Link href={`/Kaskazini/collections/matches/${m.id}`} style={{ textDecoration: 'underline', fontSize: 12 }}>Edit</Link></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}