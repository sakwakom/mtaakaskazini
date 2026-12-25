import { pageMeta } from '@/lib/seo'
/**
 * data-trove/page.tsx
 * The Data Trove landing page. Top: a grid of the latest six data updates from all three sources
 * (startup raises, From Our Past charts, football gate collections), newest first, the first as
 * a large lead. Below: one Roundup-style section per source with the next three older items and
 * a "See more" link to its full page. Items already in the top grid are not repeated. At the
 * bottom: the latest three Data stories and the latest three stories from Sports > The Analyst.
 */
import Link from 'next/link'
import type { ReactNode } from 'react'
import type { Article } from '@/payload-types'
import { AdSlot } from '@/components/AdSlot'
import { Label, MidCard } from '@/components/HomeBlocks'
import { PageCharts } from '@/components/PageCharts'
import { VisualThumb } from '@/components/VisualThumb'
import { getPayloadClient, publishedWhere } from '@/lib/articles'
import { latestIn, scopeBySlug } from '@/lib/sectionData'
import { roundOf, usdShort } from '@/lib/raises'

export const metadata = pageMeta({
  title: 'Data Trove',
  description: 'Funding, history and football numbers in one place.',
  path: '/data-trove',
})

export const dynamic = 'force-dynamic'

const PAST = '/data-trove/from-our-past'
const FETCH = 9 // per source: enough for the top grid plus a 3-item section
const TOP = 6
const SECTION = 3

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Africa/Nairobi',
  })
const kes = (n: number) => `KES ${n.toLocaleString('en-KE')}`

type Source = 'raises' | 'past' | 'gate'
type Item = {
  key: string
  source: Source
  t: number
  title: string
  sub: string
  href: string
  thumb?: ReactNode
}

const SOURCES: Record<Source, { label: string; href: string; blurb: string }> = {
  raises: { label: 'Startup raises', href: '/startups', blurb: 'Latest funding rounds' },
  past: { label: 'From Our Past', href: PAST, blurb: 'Historical Kenya data in charts' },
  gate: {
    label: 'Football gate collection',
    href: '/gate-tracker',
    blurb: 'What clubs report at the gate',
  },
}

function Card({ item, lead }: { item: Item; lead?: boolean }) {
  return (
    <Link href={item.href} className="block border-t border-rule pt-3 hover:bg-neutral-50">
      {item.thumb && <div className="mb-2">{item.thumb}</div>}
      <p className="kicker text-accent">{SOURCES[item.source].label}</p>
      <p className={`headline ${lead ? 'text-4xl md:text-5xl' : 'text-xl'}`}>{item.title}</p>
      <p className="kicker mt-1 text-neutral-500">{item.sub}</p>
    </Link>
  )
}

function Roundup({ source, items }: { source: Source; items: Item[] }) {
  if (items.length === 0) return null
  const s = SOURCES[source]
  return (
    <section className="mt-10">
      <div className="flex items-center gap-4">
        <h2 className="headline text-2xl">{s.label}</h2>
        <span className="h-1 flex-1 bg-rule" />
        <Link href={s.href} className="kicker whitespace-nowrap hover:underline">
          See more →
        </Link>
      </div>
      <p className="kicker mt-1 text-neutral-500">{s.blurb}</p>
      <div className="mt-4 grid gap-8 md:grid-cols-3">
        {items.map((i) => (
          <Link key={i.key} href={i.href} className="flex gap-4 hover:bg-neutral-50">
            {i.thumb && <div className="w-28 shrink-0">{i.thumb}</div>}
            <div className="min-w-0 border-b border-rule pb-3">
              <p className="headline text-xl">{i.title}</p>
              <p className="kicker mt-1 text-neutral-500">{i.sub}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

function Stories({
  title,
  href,
  blurb,
  items,
}: {
  title: string
  href: string
  blurb: string
  items: Article[]
}) {
  if (items.length === 0) return null
  return (
    <section className="mt-10 border-t-4 border-ink pt-4">
      <div className="mb-1 flex items-baseline justify-between">
        <Label>{title}</Label>
        <Link href={href} className="kicker hover:underline">
          More →
        </Link>
      </div>
      <p className="mb-4 text-neutral-700">{blurb}</p>
      <div className="grid gap-6 sm:grid-cols-3">
        {items.map((a) => (
          <MidCard key={a.id} a={a} />
        ))}
      </div>
    </section>
  )
}

export default async function DataTrovePage() {
  const payload = await getPayloadClient()
  const [raises, past, gates, dataStories, analyst] = await Promise.all([
    payload.find({
      collection: 'startup-raises',
      where: { hidden: { not_equals: true } },
      sort: '-date',
      limit: FETCH,
      depth: 1,
    }),
    payload.find({
      collection: 'visuals',
      where: { pastCategory: { exists: true } },
      sort: '-createdAt',
      limit: FETCH,
      depth: 1,
    }),
    payload.find({ collection: 'gate-reports', sort: '-date', limit: FETCH, depth: 0 }),
    payload.find({
      collection: 'articles',
      where: publishedWhere([{ type: { equals: 'data-story' } }]),
      sort: '-publishedAt',
      limit: 3,
      depth: 1,
    }),
    scopeBySlug('the-analyst').then((s) => (s ? latestIn(s.ids, 3) : [])),
  ])

  const bySource: Record<Source, Item[]> = {
    raises: raises.docs.map((r) => ({
      key: `r${r.id}`,
      source: 'raises',
      t: new Date(r.date).getTime(),
      title: r.startup,
      href: '/startups',
      sub: `${usdShort(r.amount)} · ${roundOf(r.round).label} · ${typeof r.niche === 'object' && r.niche ? r.niche.title : ''} · ${day(r.date)}`,
    })),
    past: past.docs.map((v) => {
      const c = typeof v.pastCategory === 'object' && v.pastCategory ? v.pastCategory : null
      return {
        key: `p${v.id}`,
        source: 'past',
        t: new Date(v.createdAt).getTime(),
        title: v.title,
        href: c ? `${PAST}?cat=${c.slug}` : PAST,
        sub: `${c?.title ?? 'History'} · ${day(v.createdAt)}`,
        thumb: <VisualThumb visual={v} />,
      }
    }),
    gate: gates.docs.map((g) => ({
      key: `g${g.id}`,
      source: 'gate',
      t: new Date(g.date).getTime(),
      title: g.club,
      href: '/gate-tracker',
      sub: `${kes(g.amount)} · v ${g.opponent} · ${day(g.date)}`,
    })),
  }

  // the top grid: the newest items across all sources; the sections show what is left, per source
  const top = Object.values(bySource)
    .flat()
    .sort((a, b) => b.t - a.t)
    .slice(0, TOP)
  const shown = new Set(top.map((i) => i.key))
  const older = (s: Source) => bySource[s].filter((i) => !shown.has(i.key)).slice(0, SECTION)
  const [lead, ...rest] = top

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">Data Trove</h1>
      <p className="mb-4 max-w-2xl text-neutral-700">
        Funding, history and football numbers, collected in one place.
      </p>
      <AdSlot slot="category-top" />
      <PageCharts page="data-trove" slot="top" className="mb-8" />

      {top.length === 0 ? (
        <p className="kicker">No data yet.</p>
      ) : (
        <section aria-label="Latest data updates" className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <Card item={lead} lead />
          <div className="grid content-start gap-4">
            {rest.slice(0, 2).map((i) => (
              <Card key={i.key} item={i} />
            ))}
          </div>
          {rest.length > 2 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:col-span-2 lg:grid-cols-3">
              {rest.slice(2).map((i) => (
                <Card key={i.key} item={i} />
              ))}
            </div>
          )}
        </section>
      )}

      <Roundup source="raises" items={older('raises')} />
      <Roundup source="past" items={older('past')} />
      <Roundup source="gate" items={older('gate')} />

      <Stories
        title="Data stories"
        href="/data"
        blurb="Kaskazini Intel stories that use data to paint an accurate picture."
        items={dataStories.docs}
      />
      <Stories
        title="The Analyst"
        href="/sports/the-analyst"
        blurb="Analysis from our sports desk."
        items={analyst}
      />
      <PageCharts page="data-trove" slot="middle" className="mt-10" />
      <PageCharts page="data-trove" slot="bottom" className="mt-10" />
    </div>
  )
}

