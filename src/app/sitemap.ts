/**
 * sitemap.ts
 * /sitemap.xml: the main pages, the section pages from the menu config, and every published
 * article, tag, author, open job, live event, public poll and public quiz. Rebuilt on every
 * request. A single sitemap holds up to 50,000 addresses.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { MetadataRoute } from 'next'
import { getPayloadClient, publishedWhere } from '@/lib/articles'
import { SECTIONS } from '@/lib/sections'
import { absUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

const STATIC = [
  '/',
  '/features',
  '/sports',
  '/tech',
  '/our-stories',
  '/data-trove',
  '/data',
  '/startups',
  '/startups/directory',
  '/startups/list-yours',
  '/privacy',
  '/startups/analysis',
  '/jobs/analysis',
  '/livescores',
  '/livescores/calendar',
  '/gate-tracker',
  '/quiz',
  '/polls',
  '/jobs',
  '/events',
  '/newsletter',
  '/search',
  '/contact',
  '/sports/jerseys',
  '/sports/referees',
  '/sports/referees/analysis',
  '/sports/players',
  '/sports/players/lineups',
  '/sports/players/minutes',
  '/sports/stadiums',
  '/sports/stadiums/analysis',
  '/sports/stadiums/insights',
  '/sports/pata-grao',
  '/sports/teams',
  '/sports/teams/sponsors',
  '/sports/teams/performance',
  '/sports/national-teams',
  '/sports/coaches',
  '/sports/injuries',
  '/sports/coaches/analysis',
  '/sports/coaches/records',
  '/sports/coach-licences',
  '/sports/venue-spend',
  '/sports/ticket-offers',
  '/sports/ticket-platforms',
  '/sports/ticket-platforms/competitions',
  '/sports/ticket-platforms/teams',
  '/sports/ticket-platforms/trends',
  '/sports/ticket-platforms/free-and-gate',
  '/sports/national-teams',
  '/sports/players/analytics',
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getPayloadClient()
  const now = new Date().toISOString()
  const rows = async (collection: string, where: any): Promise<any[]> =>
    (
      await payload.find({
        collection: collection as any,
        where,
        limit: 5000,
        pagination: false,
        depth: 0,
      })
    ).docs

  const [articles, tags, authors, jobs, events, polls, quizzes] = await Promise.all([
    rows('articles', publishedWhere()),
    rows('tags', {}),
    rows('users', { role: { in: ['author', 'editor', 'admin'] } }),
    rows('jobs', {
      and: [
        { status: { equals: 'live' } },
        { or: [{ closesAt: { exists: false } }, { closesAt: { greater_than_equal: now } }] },
      ],
    }),
    rows('events', { status: { equals: 'live' } }),
    rows('polls', { status: { in: ['live', 'closed'] } }),
    rows('quizzes', {
      and: [{ status: { equals: 'live' } }, { visibility: { equals: 'public' } }],
    }),
  ])

  const matches = (
    await payload.find({
      collection: 'matches',
      where: { and: [{ status: { equals: 'finished' } }, { hidden: { not_equals: true } }] },
      sort: '-kickoff',
      limit: 5000,
      pagination: false,
      depth: 0,
      select: { updatedAt: true } as any,
    })
  ).docs as any[]

  const sectionPages = Object.values(SECTIONS).flatMap((s) =>
    s.items.filter((i) => i.slug).map((i) => i.href),
  )
  const entry = (path: string, lastModified?: string): MetadataRoute.Sitemap[number] => ({
    url: absUrl(path),
    lastModified,
  })

  return [
    ...[...new Set([...STATIC, ...sectionPages])].map((p) => entry(p)),
    ...articles.map((a) => entry(`/article/${a.slug}`, a.updatedAt)),
    ...tags.map((t) => entry(`/tag/${t.slug}`, t.updatedAt)),
    ...authors.map((u) => entry(`/author/${u.id}`, u.updatedAt)),
    ...jobs.map((j) => entry(`/jobs/${j.slug}`, j.updatedAt)),
    ...events.map((e) => entry(`/events/${e.slug}`, e.updatedAt)),
    ...polls.map((p) => entry(`/polls/${p.slug}`, p.updatedAt)),
    ...quizzes.map((q) => entry(`/quiz/${q.slug}`, q.updatedAt)),
    ...matches.map((m) => entry(`/match/${m.id}`, m.updatedAt)),
  ]
}
