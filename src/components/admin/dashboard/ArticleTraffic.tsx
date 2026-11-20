import React from 'react'
import Link from 'next/link'
import type { Payload } from 'payload'

type ArticleMeta = { title: string; publishedAt: string }
type Ranked = { id: number; count: number; delta?: number; velocity?: number }

async function groupByArticle(
  payload: Payload,
  sinceISO: string,
  untilISO?: string,
): Promise<Map<number, number>> {
  const created: Record<string, string> = { greater_than_equal: sinceISO }
  if (untilISO) created.less_than = untilISO
  const res = await payload.find({
    collection: 'page-views',
    where: { and: [{ articleId: { exists: true } }, { createdAt: created }] },
    limit: 10000,
    depth: 0,
    overrideAccess: true,
  })
  const m = new Map<number, number>()
  for (const d of res.docs as any[]) {
    const aid = Number(d.articleId)
    if (Number.isFinite(aid)) m.set(aid, (m.get(aid) || 0) + 1)
  }
  return m
}

async function loadMeta(payload: Payload, ids: number[]): Promise<Map<number, ArticleMeta>> {
  if (ids.length === 0) return new Map()
  try {
    const res = await payload.find({
      collection: 'articles',
      where: { id: { in: ids } },
      limit: ids.length,
      depth: 0,
      overrideAccess: true,
    })
    const m = new Map<number, ArticleMeta>()
    for (const d of res.docs as any[]) {
      m.set(Number(d.id), {
        title: String(d.title || `Article #${d.id}`),
        publishedAt: String(d.publishedAt || d.createdAt || new Date().toISOString()),
      })
    }
    return m
  } catch {
    return new Map()
  }
}

function topN(map: Map<number, number>, n = 5): Ranked[] {
  return [...map.entries()]
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, n)
}

function risingDelta(last: Map<number, number>, prev: Map<number, number>, n = 5): Ranked[] {
  const out: Ranked[] = []
  for (const [id, cur] of last.entries()) {
    if (cur <= 0) continue
    const bef = prev.get(id) ?? 0
    const delta = cur - bef
    if (delta > 0) out.push({ id, count: cur, delta })
  }
  return out.sort((a, b) => (b.delta ?? 0) - (a.delta ?? 0)).slice(0, n)
}

function velocityTop(map: Map<number, number>, metas: Map<number, ArticleMeta>, n = 5): Ranked[] {
  const now = Date.now()
  const out: Ranked[] = []
  for (const [id, count] of map.entries()) {
    if (count === 0) continue
    const meta = metas.get(id)
    if (!meta) continue
    const pubTime = new Date(meta.publishedAt).getTime()
    if (isNaN(pubTime)) continue
    const days = Math.max(1, (now - pubTime) / (1000 * 3600 * 24))
    const velocity = count / days
    out.push({ id, count, velocity })
  }
  return out.sort((a, b) => (b.velocity ?? 0) - (a.velocity ?? 0)).slice(0, n)
}

function renderList(
  rows: Ranked[],
  metas: Map<number, ArticleMeta>,
  accent: string,
  mode: 'count' | 'delta' | 'velocity',
): React.ReactNode {
  if (rows.length === 0) {
    return <p style={{ margin: 0, fontSize: 12, opacity: 0.6, padding: '8px 0' }}>No data yet.</p>
  }
  const maxVal = Math.max(...rows.map((r) => mode === 'velocity' ? (r.velocity ?? 0) : r.count), 1)
  return (
    <div>
      {rows.map((r) => {
        const val = mode === 'velocity' ? (r.velocity ?? 0) : r.count
        const pct = Math.max(2, Math.round((val / maxVal) * 100))
        const title = metas.get(r.id)?.title ?? `Article #${r.id}`
        return (
          <div
            key={r.id}
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 90px',
              gap: 12,
              padding: '6px 0',
              borderBottom: '1px solid var(--theme-elevation-100, #1a2e22)',
              fontSize: 12,
            }}
          >
            <div style={{ overflow: 'hidden' }}>
              <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                <Link
                  href={`/admin/collections/articles/${r.id}`}
                  style={{ color: 'inherit', textDecoration: 'none' }}
                  title={title}
                >
                  {title}
                </Link>
              </div>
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
              {mode === 'delta' && r.delta !== undefined ? (
                <>
                  +{r.delta} <span style={{ opacity: 0.5 }}>/ {r.count}</span>
                </>
              ) : mode === 'velocity' && r.velocity !== undefined ? (
                <>
                  {r.velocity.toFixed(1)} <span style={{ opacity: 0.5 }}>/d</span>
                </>
              ) : (
                r.count.toLocaleString()
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function summary(text: string, count: number): React.ReactNode {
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
      <span style={{ opacity: 0.6, fontSize: 11 }}>
        {count} article{count === 1 ? '' : 's'}
      </span>
    </summary>
  )
}

export default async function ArticleTraffic({ payload }: { payload: Payload }) {
  const now = Date.now()
  const D = 24 * 3600 * 1000
  const iso = {
    last24: new Date(now - D).toISOString(),
    prev24: new Date(now - 2 * D).toISOString(),
    week: new Date(now - 7 * D).toISOString(),
    month: new Date(now - 30 * D).toISOString(),
    year: new Date(now - 365 * D).toISOString(),
  }

  let rising: Ranked[] = []
  let week: Ranked[] = []
  let month: Ranked[] = []
  let year: Ranked[] = []
  let velocity: Ranked[] = []
  let failed = false

  try {
    const [last24, prev24, mWeek, mMonth, mYear] = await Promise.all([
      groupByArticle(payload, iso.last24),
      groupByArticle(payload, iso.prev24, iso.last24),
      groupByArticle(payload, iso.week),
      groupByArticle(payload, iso.month),
      groupByArticle(payload, iso.year),
    ])
    rising = risingDelta(last24, prev24)
    week = topN(mWeek)
    month = topN(mMonth)
    year = topN(mYear)

    const allIds = new Set<number>()
    for (const list of [rising, week, month, year]) for (const r of list) allIds.add(r.id)
    const metas = await loadMeta(payload, [...allIds])

    velocity = velocityTop(mMonth, metas)

    if (failed) return null
    if ([rising, week, month, year, velocity].every((x) => x.length === 0)) return null

    const card: React.CSSProperties = {
      padding: '4px 16px 12px',
      border: '1px solid var(--theme-elevation-150, #2a4a3a)',
      borderRadius: 8,
      background: 'var(--theme-elevation-50, #0f1a14)',
    }
    const sep = '1px solid var(--theme-elevation-150, #2a4a3a)'

    return (
      <section style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 12 }}>
          <h2 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, opacity: 0.8, margin: 0 }}>
            Article traffic
          </h2>
        </div>
        <div style={card}>
          <details open>
            {summary('Currently rising (24h vs prev 24h)', rising.length)}
            <div style={{ marginBottom: 8 }}>{renderList(rising, metas, '#83c68e', 'delta')}</div>
          </details>
          <details style={{ borderTop: sep }}>
            {summary('Views per day (velocity)', velocity.length)}
            <div style={{ marginTop: 8 }}>{renderList(velocity, metas, '#ffb040', 'velocity')}</div>
          </details>
          <details style={{ borderTop: sep }}>
            {summary('Most read this week', week.length)}
            <div style={{ marginTop: 8 }}>{renderList(week, metas, '#83c68e', 'count')}</div>
          </details>
          <details style={{ borderTop: sep }}>
            {summary('Most read this month', month.length)}
            <div style={{ marginTop: 8 }}>{renderList(month, metas, '#5a8dee', 'count')}</div>
          </details>
          <details style={{ borderTop: sep }}>
            {summary('Most read this year', year.length)}
            <div style={{ marginTop: 8 }}>{renderList(year, metas, '#c78a3e', 'count')}</div>
          </details>
        </div>
      </section>
    )
  } catch {
    return null
  }
}