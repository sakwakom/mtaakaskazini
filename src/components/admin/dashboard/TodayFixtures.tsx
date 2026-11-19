import React from 'react'
import Link from 'next/link'
import type { Payload } from 'payload'

type MatchRow = {
  id: number | string
  kickoff?: string
  status?: string
  homeTeam?: unknown
  awayTeam?: unknown
  competition?: unknown
}

function nameOf(v: unknown): string {
  if (v && typeof v === 'object' && 'name' in (v as Record<string, unknown>)) {
    const n = (v as { name?: unknown }).name
    if (n) return String(n)
  }
  return '?'
}

function todayRange(): { day: string; start: string; end: string } {
  const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
  return {
    day,
    start: `${day}T00:00:00+03:00`,
    end: `${day}T23:59:59.999+03:00`,
  }
}

function timeOf(iso?: string): string {
  if (!iso) return '--'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '--'
  return d.toLocaleTimeString('en-GB', {
    timeZone: 'Africa/Nairobi',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

function pillStyle(status: string | undefined): React.CSSProperties {
  const base: React.CSSProperties = {
    display: 'inline-block',
    fontSize: 10,
    padding: '2px 6px',
    borderRadius: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontWeight: 600,
  }
  switch (status) {
    case 'live':
    case 'halftime':
      return { ...base, background: '#c4342b', color: '#fff' }
    case 'finished':
      return { ...base, background: '#1f5c2c', color: '#fff' }
    case 'postponed':
      return { ...base, background: '#3a3a3a', color: '#bbb' }
    case 'scheduled':
    default:
      return { ...base, background: '#1e3a5c', color: '#cfe3ff' }
  }
}

export default async function TodayFixtures({ payload }: { payload: Payload }) {
  const { day, start, end } = todayRange()
  let rows: MatchRow[] = []
  let failed = false
  try {
    const res = await payload.find({
      collection: 'matches',
      where: {
        and: [
          { kickoff: { greater_than_equal: start } },
          { kickoff: { less_than_equal: end } },
        ],
      },
      sort: 'kickoff',
      limit: 50,
      depth: 1,
      overrideAccess: true,
    })
    rows = (res.docs ?? []) as unknown as MatchRow[]
  } catch {
    failed = true
  }

  const cardStyle: React.CSSProperties = {
    padding: 16,
    border: '1px solid var(--theme-elevation-150, #2a4a3a)',
    borderRadius: 8,
    background: 'var(--theme-elevation-50, #0f1a14)',
  }
  const thStyle: React.CSSProperties = {
    textAlign: 'left',
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
    padding: '6px 8px',
    opacity: 0.7,
    borderBottom: '1px solid var(--theme-elevation-150, #2a4a3a)',
  }
  const tdStyle: React.CSSProperties = {
    padding: '8px',
    fontSize: 13,
    borderBottom: '1px solid var(--theme-elevation-100, #1a2e22)',
    verticalAlign: 'middle',
  }

  return (
    <section style={{ marginBottom: 32 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 12 }}>
        <h2 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, opacity: 0.8, margin: 0 }}>
          Today&apos;s fixtures
        </h2>
        <span style={{ fontSize: 11, opacity: 0.6 }}>
          {day} - {rows.length} match{rows.length === 1 ? '' : 'es'}
        </span>
      </div>
      <div style={cardStyle}>
        {failed ? (
          <p style={{ margin: 0, fontSize: 13, opacity: 0.7 }}>Today&apos;s fixtures unavailable.</p>
        ) : rows.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13, opacity: 0.7 }}>
            No fixtures scheduled for today.{' '}
            <Link href="/admin/collections/matches/create" style={{ textDecoration: 'underline' }}>
              Add a match
            </Link>
          </p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>Time</th>
                <th style={thStyle}>Competition</th>
                <th style={thStyle}>Match</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={String(m.id)}>
                  <td style={{ ...tdStyle, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>{timeOf(m.kickoff)}</td>
                  <td style={tdStyle}>{nameOf(m.competition)}</td>
                  <td style={tdStyle}>
                    {nameOf(m.homeTeam)} <span style={{ opacity: 0.5 }}>vs</span> {nameOf(m.awayTeam)}
                  </td>
                  <td style={tdStyle}>
                    <span style={pillStyle(m.status)}>{m.status ?? '--'}</span>
                  </td>
                  <td style={{ ...tdStyle, textAlign: 'right' }}>
                    <Link
                      href={`/admin/collections/matches/${m.id}`}
                      style={{ textDecoration: 'underline', fontSize: 12 }}
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  )
}