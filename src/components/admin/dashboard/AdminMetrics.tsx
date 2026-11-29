import React from 'react'
import Link from 'next/link'
import type { Payload } from 'payload'

async function safeCount(payload: Payload, args: any): Promise<number | null> {
  try {
    const res = await payload.count({ ...args, overrideAccess: true })
    return res.totalDocs
  } catch {
    return null
  }
}

async function distinctSessions(payload: Payload, sinceISO: string): Promise<number | null> {
  try {
    const res = await payload.find({
      collection: 'page-views',
      where: { createdAt: { greater_than_equal: sinceISO } },
      limit: 2000,
      depth: 0,
      overrideAccess: true,
    })
    const set = new Set<string>()
    for (const d of res.docs as any[]) {
      const s = d?.session
      if (s) set.add(String(s))
    }
    return set.size
  } catch {
    return null
  }
}

export default async function AdminMetrics({ payload }: { payload: Payload }) {
  const now = Date.now()
  const fiveMinAgo = new Date(now - 5 * 60 * 1000).toISOString()
  const todayStartISO =
    new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' }) + 'T00:00:00+03:00'

  const [users, subscribers, livePolls, liveJobs, liveQuizzes, liveReaders, viewsToday, totalViews] =
    await Promise.all([
      safeCount(payload, { collection: 'users' }),
      safeCount(payload, { collection: 'subscribers' }),
      safeCount(payload, { collection: 'polls', where: { status: { equals: 'live' } } }),
      safeCount(payload, { collection: 'jobs', where: { status: { equals: 'live' } } }),
      safeCount(payload, { collection: 'quizzes', where: { status: { equals: 'live' } } }),
      distinctSessions(payload, fiveMinAgo),
      safeCount(payload, { collection: 'page-views', where: { createdAt: { greater_than_equal: todayStartISO } } }),
      safeCount(payload, { collection: 'page-views' }),
    ])

  type Tone = 'normal' | 'active' | 'traffic'
  type Tile = { label: string; hint?: string; count: number | null; href: string; tone: Tone }
  const tiles: Tile[] = [
    { label: 'Users', count: users, href: '/Kaskazini/collections/users', tone: 'normal' },
    { label: 'Subscribers', count: subscribers, href: '/Kaskazini/collections/subscribers', tone: 'normal' },
    { label: 'Live polls', count: livePolls, href: '/Kaskazini/collections/polls?where[status][equals]=live', tone: 'active' },
    { label: 'Live jobs', count: liveJobs, href: '/Kaskazini/collections/jobs?where[status][equals]=live', tone: 'active' },
    { label: 'Live quizzes', count: liveQuizzes, href: '/Kaskazini/collections/quizzes?where[status][equals]=live', tone: 'active' },
    {
      label: 'Live readers',
      hint: 'Distinct sessions, last 5 min',
      count: liveReaders,
      href: '/Kaskazini/collections/page-views',
      tone: 'traffic',
    },
    { label: 'Views today', count: viewsToday, href: '/Kaskazini/collections/page-views', tone: 'traffic' },
    { label: 'Total views', count: totalViews, href: '/Kaskazini/collections/page-views', tone: 'traffic' },
  ]

  const cardStyle: React.CSSProperties = {
    padding: 14,
    border: '1px solid var(--theme-elevation-150, #2a4a3a)',
    borderRadius: 8,
    background: 'var(--theme-elevation-50, #0f1a14)',
    textDecoration: 'none',
    display: 'block',
    color: 'inherit',
  }
  const labelStyle: React.CSSProperties = {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 1,
    opacity: 0.75,
  }
  const hintStyle: React.CSSProperties = { fontSize: 11, opacity: 0.55, marginTop: 2 }
  const numStyle = (c: number | null, tone: Tone): React.CSSProperties => {
    const base: React.CSSProperties = {
      fontSize: 24,
      fontWeight: 700,
      marginTop: 4,
      fontFamily: 'monospace',
    }
    if (c === null) return { ...base, color: '#888' }
    if (tone === 'active' && c > 0) return { ...base, color: '#ffb040' }
    if (tone === 'traffic') return { ...base, color: '#83c68e' }
    return { ...base, color: 'inherit' }
  }

  return (
    <section style={{ marginBottom: 32 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 12 }}>
        <h2 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, opacity: 0.8, margin: 0 }}>
          Site metrics
        </h2>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 12,
        }}
      >
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} style={cardStyle}>
            <div style={labelStyle}>{t.label}</div>
            <div style={numStyle(t.count, t.tone)}>{t.count === null ? '?' : t.count.toLocaleString()}</div>
            {t.hint && <div style={hintStyle}>{t.hint}</div>}
          </Link>
        ))}
      </div>
    </section>
  )
}