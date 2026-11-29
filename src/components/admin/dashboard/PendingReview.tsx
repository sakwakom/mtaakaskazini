import React from 'react'
import Link from 'next/link'
import type { Payload } from 'payload'

async function safeCount(payload: Payload, collection: any): Promise<number | null> {
  try { return (await payload.count({ collection, where: { status: { equals: 'pending' } } })).totalDocs } catch { return null }
}

const TARGETS = [
  { collection: 'articles', label: 'Articles' }, { collection: 'quizzes', label: 'Quizzes' },
  { collection: 'polls', label: 'Polls' }, { collection: 'jobs', label: 'Jobs' },
  { collection: 'events', label: 'Events' }, { collection: 'comments', label: 'Comments' },
]

export default async function PendingReview({ payload }: { payload: Payload }) {
  const counts = await Promise.all(TARGETS.map((t) => safeCount(payload, t.collection)))
  const rows = TARGETS.map((t, i) => ({ ...t, count: counts[i] }))
  const total = rows.reduce((s, r) => s + (r.count ?? 0), 0)

  if (total === 0) return <p style={{ margin: 0, fontSize: 13, opacity: 0.7 }}>No items pending review.</p>

  const itemStyle: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 4px', borderBottom: '1px solid var(--theme-elevation-100, #1a2e22)', textDecoration: 'none', color: 'inherit', fontSize: 13 }
  const countStyle = (n: number | null): React.CSSProperties => ({ fontSize: 16, fontWeight: 700, color: n === null ? '#888' : n > 0 ? '#ffb040' : '#6b7f6f', fontFamily: 'monospace', minWidth: 28, textAlign: 'right' })

  return (
    <div>
      {rows.map((r, i) => (
        <Link key={r.label} href={`/Kaskazini/collections/${r.collection}?where[status][equals]=pending`} style={{ ...itemStyle, borderBottom: i === rows.length - 1 ? 'none' : itemStyle.borderBottom }}>
          <span>{r.label}</span>
          <span style={countStyle(r.count)}>{r.count ?? '?'}</span>
        </Link>
      ))}
    </div>
  )
}