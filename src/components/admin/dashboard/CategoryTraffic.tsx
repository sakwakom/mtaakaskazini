import React from 'react'
import type { Payload } from 'payload'

async function getCategoryCounts(payload: Payload, sinceISO: string): Promise<Map<string, number>> {
  const res = await payload.find({
    collection: 'page-views',
    where: { createdAt: { greater_than_equal: sinceISO } },
    limit: 10000,
    depth: 0,
    overrideAccess: true,
  })
  const m = new Map<string, number>()
  for (const d of res.docs as any[]) {
    const c = String(d?.category || 'Uncategorised').trim()
    m.set(c, (m.get(c) || 0) + 1)
  }
  return m
}

export default async function CategoryTraffic({ payload }: { payload: Payload }) {
  const sinceISO = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString()
  let counts = new Map<string, number>()
  let failed = false
  try {
    counts = await getCategoryCounts(payload, sinceISO)
  } catch {
    failed = true
  }

  if (failed || counts.size === 0) return null

  const sorted = [...counts.entries()]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)

  const maxCount = sorted[0]?.count ?? 1
  const cardStyle: React.CSSProperties = {
    padding: 16,
    border: '1px solid var(--theme-elevation-150, #2a4a3a)',
    borderRadius: 8,
    background: 'var(--theme-elevation-50, #0f1a14)',
  }

  return (
    <section style={{ marginBottom: 32 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 12 }}>
        <h2 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, opacity: 0.8, margin: 0 }}>
          Top categories - last 30 days
        </h2>
      </div>
      <div style={cardStyle}>
        {sorted.map((r) => {
          const pct = Math.max(2, Math.round((r.count / maxCount) * 100))
          return (
            <div
              key={r.category}
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 60px',
                alignItems: 'center',
                gap: 12,
                padding: '8px 0',
                borderBottom: '1px solid var(--theme-elevation-100, #1a2e22)',
                fontSize: 13,
              }}
            >
              <div>
                <div style={{ fontWeight: 600 }}>{r.category}</div>
                <div
                  style={{
                    height: 4,
                    background: '#5a8dee',
                    opacity: 0.6,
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
    </section>
  )
}