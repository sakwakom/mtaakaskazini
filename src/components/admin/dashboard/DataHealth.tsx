import React from 'react'
import Link from 'next/link'
import type { Payload } from 'payload'

type Tile = {
  label: string
  hint: string
  count: number | null
  href: string
}

const ACTIVE: ('scheduled' | 'live' | 'halftime')[] = ['scheduled', 'live', 'halftime']

async function safeCount(payload: Payload, args: any): Promise<number | null> {
  try {
    const res = await payload.count(args)
    return res.totalDocs
  } catch {
    return null
  }
}

export default async function DataHealth({ payload }: { payload: Payload }) {
  const [noStadium, noOfficials, noScore, noSport, noGender, noSeries] = await Promise.all([
    safeCount(payload, {
      collection: 'matches',
      where: { and: [{ status: { in: ACTIVE } }, { stadium: { exists: false } }] },
    }),
    safeCount(payload, {
      collection: 'matches',
      where: { and: [{ status: { in: ACTIVE } }, { officials: { exists: false } }] },
    }),
    safeCount(payload, {
      collection: 'matches',
      where: {
        and: [
          { status: { equals: 'finished' } },
          { or: [{ homeScore: { exists: false } }, { awayScore: { exists: false } }] },
        ],
      },
    }),
    safeCount(payload, { collection: 'teams', where: { sport: { exists: false } } }),
    safeCount(payload, { collection: 'teams', where: { gender: { exists: false } } }),
    safeCount(payload, { collection: 'competitions', where: { series: { exists: false } } }),
  ])

  let phId: number | string | null = null
  try {
    const ph = await payload.find({ collection: 'stadiums', where: { name: { like: 'Ground to be confirmed' } }, limit: 1, depth: 0 })
    phId = (ph.docs[0] as any)?.id ?? null
  } catch {
    phId = null
  }
  const noGround = phId
    ? await safeCount(payload, { collection: 'matches', where: { and: [{ status: { in: ACTIVE } }, { stadium: { equals: phId } }] } })
    : null
  const activeQs = 'where[and][0][status][in][0]=scheduled&where[and][0][status][in][1]=live&where[and][0][status][in][2]=halftime'

  const tiles: Tile[] = [
    ...(phId
      ? [
          {
            label: 'Fixtures at the placeholder ground',
            hint: 'Ground not confirmed yet. Set the real ground, or add the team under Stadiums > Home teams.',
            count: noGround,
            href: `/Kaskazini/collections/matches?where[and][0][stadium][equals]=${phId}&where[and][1][status][in][0]=scheduled&where[and][1][status][in][1]=live&where[and][1][status][in][2]=halftime`,
          } as Tile,
        ]
      : []),
    {
      label: 'Fixtures missing stadium',
      hint: 'Active matches with no stadium set.',
      count: noStadium,
      href: `/Kaskazini/collections/matches?${activeQs}&where[and][1][stadium][exists]=false`,
    },
    {
      label: 'Fixtures missing officials',
      hint: 'Active matches with no officials recorded.',
      count: noOfficials,
      href: `/Kaskazini/collections/matches?${activeQs}&where[and][1][officials][exists]=false`,
    },
    {
      label: 'Finished missing score',
      hint: 'Finished matches with home or away score missing.',
      count: noScore,
      href: '/Kaskazini/collections/matches?where[and][0][status][equals]=finished&where[and][1][or][0][homeScore][exists]=false&where[and][1][or][1][awayScore][exists]=false',
    },
    {
      label: 'Teams missing sport',
      hint: 'Blocks competition entry filters.',
      count: noSport,
      href: '/Kaskazini/collections/teams?where[sport][exists]=false',
    },
    {
      label: 'Teams missing gender',
      hint: 'Blocks competition entry filters.',
      count: noGender,
      href: '/Kaskazini/collections/teams?where[gender][exists]=false',
    },
    {
      label: 'Competitions missing series',
      hint: 'Breaks cross-season history.',
      count: noSeries,
      href: '/Kaskazini/collections/competitions?where[series][exists]=false',
    },
  ]

  const cardStyle: React.CSSProperties = {
    padding: 16,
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
  const hintStyle: React.CSSProperties = { fontSize: 12, opacity: 0.6, marginTop: 4, lineHeight: 1.35 }
  const numStyle = (c: number | null): React.CSSProperties => ({
    fontSize: 28,
    fontWeight: 700,
    marginTop: 6,
    color: c === null ? '#888' : c > 0 ? '#ff6b61' : '#83c68e',
  })

  return (
    <section style={{ marginBottom: 32 }}>
      <h2 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12, opacity: 0.8 }}>
        Data health
      </h2>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
        }}
      >
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} style={cardStyle}>
            <div style={labelStyle}>{t.label}</div>
            <div style={numStyle(t.count)}>{t.count === null ? '?' : t.count}</div>
            <div style={hintStyle}>{t.hint}</div>
          </Link>
        ))}
      </div>
    </section>
  )
}
