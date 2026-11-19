import React from 'react'
import Link from 'next/link'
import type { Payload } from 'payload'

type Row = {
  collection: string
  slug: string
  label: string
  count: number | null
}

async function safeCount(payload: Payload, collection: any): Promise<number | null> {
  try {
    const res = await payload.count({
      collection,
      where: { status: { equals: 'pending' } },
    })
    return res.totalDocs
  } catch {
    return null
  }
}

const TARGETS: { collection: string; slug: string; label: string }[] = [
  { collection: 'articles', slug: 'articles', label: 'Articles' },
  { collection: 'quizzes', slug: 'quizzes', label: 'Quizzes' },
  { collection: 'polls', slug: 'polls', label: 'Polls' },
  { collection: 'jobs', slug: 'jobs', label: 'Jobs' },
  { collection: 'events', slug: 'events', label: 'Events' },
  { collection: 'comments', slug: 'comments', label: 'Comments' },
]

export default async function PendingReview({ payload }: { payload: Payload }) {
  const counts = await Promise.all(TARGETS.map((t) => safeCount(payload, t.collection)))
  const rows: Row[] = TARGETS.map((t, i) => ({ ...t, count: counts[i] }))
  const totalKnown = rows.reduce((sum, r) => sum + (r.count ?? 0), 0)
  const anyError = rows.some((r) => r.count === null)

  if (totalKnown === 0 && !anyError) return null

  const cardStyle: React.CSSProperties = {
    padding: 16,
    border: '1px solid var(--theme-elevation-150, #2a4a3a)',
    borderRadius: 8,
    background: 'var(--theme-elevation-50, #0f1a14)',
  }
  const itemStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 4px',
    borderBottom: '1px solid var(--theme-elevation-100, #1a2e22)',
    textDecoration: 'none',
    color: 'inherit',
    fontSize: 13,
  }
  const countStyle = (n: number | null): React.CSSProperties => ({
    fontSize: 18,
    fontWeight: 700,
    color: n === null ? '#888' : n > 0 ? '#ffb040' : '#6b7f6f',
    fontFamily: 'monospace',
    minWidth: 28,
    textAlign: 'right',
  })

  return (
    <section style={{ marginBottom: 32 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 12 }}>
        <h2 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, opacity: 0.8, margin: 0 }}>
          Pending review
        </h2>
        <span style={{ fontSize: 11, opacity: 0.6 }}>
          {totalKnown} item{totalKnown === 1 ? '' : 's'} awaiting editor approval
        </span>
      </div>
      <div style={cardStyle}>
        {rows.map((r, i) => (
          <Link
            key={r.slug}
            href={`/admin/collections/${r.slug}?where[status][equals]=pending`}
            style={{ ...itemStyle, borderBottom: i === rows.length - 1 ? 'none' : itemStyle.borderBottom }}
          >
            <span>{r.label}</span>
            <span style={countStyle(r.count)}>{r.count === null ? '?' : r.count}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}