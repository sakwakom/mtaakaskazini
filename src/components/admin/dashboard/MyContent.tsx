import React from 'react'
import Link from 'next/link'
import type { Payload } from 'payload'

type Status = 'draft' | 'pending' | 'live'
type Row = {
  label: string
  slug: string
  counts: Record<Status, number | null>
  missing: boolean
}

async function countOwned(
  payload: Payload,
  collection: any,
  userId: number | string,
  status: Status,
): Promise<number | null> {
  for (const field of ['owner', 'author']) {
    try {
      const res = await payload.count({
        collection,
        where: {
          and: [{ [field]: { equals: userId } }, { status: { equals: status } }],
        },
        overrideAccess: true,
      })
      return res.totalDocs
    } catch {
      // try the next field name
    }
  }
  return null
}

async function countsFor(
  payload: Payload,
  collection: any,
  userId: number | string,
): Promise<{ counts: Record<Status, number | null>; missing: boolean }> {
  const [d, p, l] = await Promise.all([
    countOwned(payload, collection, userId, 'draft'),
    countOwned(payload, collection, userId, 'pending'),
    countOwned(payload, collection, userId, 'live'),
  ])
  return {
    counts: { draft: d, pending: p, live: l },
    missing: d === null && p === null && l === null,
  }
}

export default async function MyContent({
  payload,
  userId,
}: {
  payload: Payload
  userId: number | string
}) {
  const [articles, quizzes, jobs, polls] = await Promise.all([
    countsFor(payload, 'articles', userId),
    countsFor(payload, 'quizzes', userId),
    countsFor(payload, 'jobs', userId),
    countsFor(payload, 'polls', userId),
  ])

  const rows: Row[] = [
    { label: 'Articles', slug: 'articles', ...articles },
    { label: 'Quizzes', slug: 'quizzes', ...quizzes },
    { label: 'Jobs', slug: 'jobs', ...jobs },
    { label: 'Polls', slug: 'polls', ...polls },
  ]

  const pendingTotal = rows.reduce((s, r) => s + (r.counts.pending ?? 0), 0)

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
  }
  const numTd = (v: number | null, highlight = false): React.CSSProperties => ({
    ...tdStyle,
    fontFamily: 'monospace',
    textAlign: 'right',
    fontWeight: 600,
    color: v === null ? '#888' : highlight && v > 0 ? '#ffb040' : 'inherit',
  })
  const linkStyle: React.CSSProperties = {
    textDecoration: 'underline',
    fontSize: 12,
    marginRight: 12,
  }

  return (
    <section style={{ marginBottom: 32 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 12 }}>
        <h2 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, opacity: 0.8, margin: 0 }}>
          My content
        </h2>
        {pendingTotal > 0 && (
          <span style={{ fontSize: 11, color: '#ffb040' }}>
            {pendingTotal} pending review
          </span>
        )}
      </div>
      <div style={cardStyle}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={thStyle}>Collection</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Draft</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Pending</th>
              <th style={{ ...thStyle, textAlign: 'right' }}>Live</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.slug}>
                <td style={tdStyle}>
                  {r.missing ? (
                    <span style={{ opacity: 0.5 }}>{r.label} (no owner field)</span>
                  ) : (
                    <Link href={`/Kaskazini/collections/${r.slug}`} style={{ textDecoration: 'underline' }}>
                      {r.label}
                    </Link>
                  )}
                </td>
                <td style={numTd(r.counts.draft)}>
                  {r.missing ? '—' : (
                    <Link
                      href={`/Kaskazini/collections/${r.slug}?where[status][equals]=draft`}
                      style={{ color: 'inherit', textDecoration: 'none' }}
                    >
                      {r.counts.draft ?? '?'}
                    </Link>
                  )}
                </td>
                <td style={numTd(r.counts.pending, true)}>
                  {r.missing ? '—' : (
                    <Link
                      href={`/Kaskazini/collections/${r.slug}?where[status][equals]=pending`}
                      style={{ color: 'inherit', textDecoration: 'none' }}
                    >
                      {r.counts.pending ?? '?'}
                    </Link>
                  )}
                </td>
                <td style={numTd(r.counts.live)}>
                  {r.missing ? '—' : (
                    <Link
                      href={`/Kaskazini/collections/${r.slug}?where[status][equals]=live`}
                      style={{ color: 'inherit', textDecoration: 'none' }}
                    >
                      {r.counts.live ?? '?'}
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ marginTop: 12, fontSize: 12 }}>
          <span style={{ opacity: 0.6, marginRight: 8 }}>Create new:</span>
          <Link href="/Kaskazini/collections/articles/create" style={linkStyle}>Article</Link>
          <Link href="/Kaskazini/collections/quizzes/create" style={linkStyle}>Quiz</Link>
          <Link href="/Kaskazini/collections/jobs/create" style={linkStyle}>Job</Link>
          <Link href="/Kaskazini/collections/polls/create" style={linkStyle}>Poll</Link>
        </div>
      </div>
    </section>
  )
}