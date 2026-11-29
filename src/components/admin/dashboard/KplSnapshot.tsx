import React from 'react'
import Link from 'next/link'
import type { Payload } from 'payload'
import { standings, type M, type StandingRow } from '@/lib/standings'

function nameOf(v: unknown): string {
  if (v && typeof v === 'object' && 'name' in (v as Record<string, unknown>)) {
    const n = (v as { name?: unknown }).name
    if (n) return String(n)
  }
  return ''
}

async function findKpl(payload: Payload): Promise<{ id: number | string; name: string } | null> {
  for (const term of ['Kenya Premier League', 'KPL']) {
    try {
      const res = await payload.find({
        collection: 'competitions',
        where: { and: [{ name: { like: term } }, { active: { equals: true } }] },
        limit: 5,
        depth: 0,
        overrideAccess: true,
      })
      if (res.docs.length > 0) {
        const d = res.docs[0] as unknown as { id: number | string; name?: string }
        return { id: d.id, name: d.name ?? term }
      }
    } catch {
      /* try next */
    }
  }
  return null
}

export default async function KplSnapshot({ payload }: { payload: Payload }) {
  const comp = await findKpl(payload)
  if (!comp) return null

  let rows: StandingRow[] = []
  let failed = false
  try {
    const res = await payload.find({
      collection: 'matches',
      where: {
        and: [{ competition: { equals: comp.id } }, { status: { equals: 'finished' } }],
      },
      limit: 500,
      depth: 1,
      overrideAccess: true,
    })
    const Ms: M[] = (res.docs as any[]).map((m) => ({
      id: typeof m.id === 'number' ? m.id : undefined,
      home: nameOf(m.homeTeam),
      away: nameOf(m.awayTeam),
      homeScore: typeof m.homeScore === 'number' ? m.homeScore : Number(m.homeScore),
      awayScore: typeof m.awayScore === 'number' ? m.awayScore : Number(m.awayScore),
      status: String(m.status ?? ''),
      group: null,
    }))
    const tables = standings(Ms)
    const main = tables.find((t) => (t.group ?? '') === '') ?? tables[0]
    rows = (main?.rows ?? []).slice(0, 4)
  } catch {
    failed = true
  }

  if (failed || rows.length === 0) return null

  const thStyle: React.CSSProperties = {
    textAlign: 'right',
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
    padding: '6px 8px',
    opacity: 0.7,
    borderBottom: '1px solid var(--theme-elevation-150, #2a4a3a)',
  }
  const tdStyle: React.CSSProperties = {
    padding: '8px',
    fontSize: 12,
    borderBottom: '1px solid var(--theme-elevation-100, #1a2e22)',
    fontFamily: 'monospace',
    textAlign: 'right',
  }
  const posStyle: React.CSSProperties = { ...tdStyle, textAlign: 'left', fontWeight: 700 }
  const nameStyle: React.CSSProperties = {
    ...tdStyle,
    textAlign: 'left',
    fontFamily: 'inherit',
    fontWeight: 600,
    maxWidth: 180,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  }
  const summaryStyle: React.CSSProperties = {
    cursor: 'pointer',
    fontSize: 12,
    fontWeight: 600,
    padding: '8px 0',
    listStyle: 'none',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  }
  const cardStyle: React.CSSProperties = {
    padding: '4px 16px 12px',
    border: '1px solid var(--theme-elevation-150, #2a4a3a)',
    borderRadius: 8,
    background: 'var(--theme-elevation-50, #0f1a14)',
  }

  return (
    <section style={{ marginBottom: 32 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 12 }}>
        <h2 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, opacity: 0.8, margin: 0 }}>
          {comp.name} - top 4
        </h2>
        <Link
          href={`/Kaskazini/collections/competitions/${comp.id}`}
          style={{ fontSize: 11, opacity: 0.6, textDecoration: 'underline' }}
        >
          open competition
        </Link>
      </div>
      <div style={cardStyle}>
        <details>
          <summary style={summaryStyle}>
            <span style={{ textTransform: 'uppercase', letterSpacing: 1, opacity: 0.8 }}>
              Standings snapshot
            </span>
            <span style={{ opacity: 0.6, fontSize: 11 }}>{rows.length} teams</span>
          </summary>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 8 }}>
            <thead>
              <tr>
                <th style={{ ...thStyle, textAlign: 'left' }}>#</th>
                <th style={{ ...thStyle, textAlign: 'left' }}>Team</th>
                <th style={thStyle}>P</th>
                <th style={thStyle}>W</th>
                <th style={thStyle}>D</th>
                <th style={thStyle}>L</th>
                <th style={thStyle}>GD</th>
                <th style={thStyle}>Pts</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.team}>
                  <td style={posStyle}>{i + 1}</td>
                  <td style={nameStyle} title={r.team}>{r.team}</td>
                  <td style={tdStyle}>{r.played}</td>
                  <td style={tdStyle}>{r.won}</td>
                  <td style={tdStyle}>{r.drawn}</td>
                  <td style={tdStyle}>{r.lost}</td>
                  <td style={tdStyle}>{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
                  <td style={{ ...tdStyle, fontWeight: 700 }}>{r.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </div>
    </section>
  )
}