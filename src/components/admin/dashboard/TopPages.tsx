import React from 'react'
import type { Payload } from 'payload'

type Row = { path: string; count: number }

async function load(
  payload: Payload,
  sinceISO: string,
): Promise<{ top: Row[]; bottom: Row[]; scanned: number; total: number; failed: boolean }> {
  try {
    const res = await payload.find({
      collection: 'page-views',
      where: { createdAt: { greater_than_equal: sinceISO } },
      limit: 5000,
      depth: 0,
      overrideAccess: true,
    })
    const m = new Map<string, number>()
    for (const d of res.docs as any[]) {
      const p = String(d?.path || '').trim()
      if (!p) continue
      m.set(p, (m.get(p) || 0) + 1)
    }
    const sorted = [...m.entries()]
      .map(([path, count]) => ({ path, count }))
      .sort((a, b) => b.count - a.count)
    const top = sorted.slice(0, 5)
    const bottom = sorted.length > 5 ? sorted.slice(-5).reverse() : []
    return { top, bottom, scanned: res.docs.length, total: res.totalDocs, failed: false }
  } catch {
    return { top: [], bottom: [], scanned: 0, total: 0, failed: true }
  }
}

function List({
  rows,
  maxCount,
  accent,
  emptyLabel,
}: {
  rows: Row[]
  maxCount: number
  accent: string
  emptyLabel: string
}) {
  if (rows.length === 0) {
    return <p style={{ margin: 0, fontSize: 12, opacity: 0.6, padding: '8px 0' }}>{emptyLabel}</p>
  }
  return (
    <div>
      {rows.map((r) => {
        const pct = maxCount > 0 ? Math.max(2, Math.round((r.count / maxCount) * 100)) : 0
        return (
          <div
            key={r.path}
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 60px',
              alignItems: 'center',
              gap: 12,
              padding: '6px 0',
              borderBottom: '1px solid var(--theme-elevation-100, #1a2e22)',
              fontSize: 12,
            }}
          >
            <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <a
                href={r.path}
                target="_blank"
                rel="noreferrer"
                style={{ color: 'inherit', textDecoration: 'none' }}
                title={r.path}
              >
                {r.path}
              </a>
              <div
                style={{
                  height: 3,
                  background: accent,
                  opacity: 0.55,
                  borderRadius: 2,
                  marginTop: 4,
                  width: `${pct}%`,
                }}
              />
            </div>
            <div style={{ fontFamily: 'monospace', textAlign: 'right', fontWeight: 600 }}>
              {r.count.toLocaleString()}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function summaryLabel(text: string, count: number): React.ReactNode {
  return (
    <summary
      style={{
        cursor: 'pointer',
        fontSize: 12,
        fontWeight: 600,
        padding: '8px 0',
        listStyle: 'none',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
      }}
    >
      <span style={{ textTransform: 'uppercase', letterSpacing: 1, opacity: 0.8 }}>{text}</span>
      <span style={{ opacity: 0.6, fontSize: 11 }}>{count} page{count === 1 ? '' : 's'}</span>
    </summary>
  )
}

export default async function TopPages({ payload }: { payload: Payload }) {
  const sinceISO = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  const { top, bottom, scanned, total, failed } = await load(payload, sinceISO)
  if (failed || top.length === 0) return null

  const maxTop = top[0]?.count ?? 0
  const maxBottom = bottom.length > 0 ? Math.max(...bottom.map((r) => r.count)) : 0
  const truncated = total > scanned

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
          Pages - last 30 days
        </h2>
        <span style={{ fontSize: 11, opacity: 0.6 }}>
          {total.toLocaleString()} view{total === 1 ? '' : 's'}
          {truncated ? ` (scanned most recent ${scanned.toLocaleString()})` : ''}
        </span>
      </div>
      <div style={cardStyle}>
        <details>
          {summaryLabel('Top 5 most viewed', top.length)}
          <div style={{ marginBottom: 8 }}>
            <List rows={top} maxCount={maxTop} accent="#83c68e" emptyLabel="No views yet." />
          </div>
        </details>
        <details style={{ borderTop: '1px solid var(--theme-elevation-150, #2a4a3a)' }}>
          {summaryLabel('Bottom 5 (least viewed, excluding zero)', bottom.length)}
          <div style={{ marginTop: 8 }}>
            <List
              rows={bottom}
              maxCount={maxBottom}
              accent="#c4342b"
              emptyLabel="Not enough distinct pages yet."
            />
          </div>
        </details>
      </div>
    </section>
  )
}