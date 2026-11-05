import { notFound } from 'next/navigation'
import { ArticleCard } from '@/components/ArticleCard'
import { AdSlot } from '@/components/AdSlot'
import { getPayloadClient, publishedWhere } from '@/lib/articles'
import { permanentRedirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

const SECTIONS: Record<string, { type: string; title: string; note?: string }> = {
  features: { type: 'feature', title: 'Features' },
  'our-people': { type: 'our-people', title: 'Our People' },
  'press-releases': {
    type: 'press-release',
    title: 'Press Releases',
    note: 'Statements issued by organisations. Published as received and not written by the Kaskazini Intel newsroom.',
  },
  sponsored: {
    type: 'sponsored',
    title: 'Sponsored',
    note: 'Paid content from our partners.',
  },
}

export default async function SectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const section = SECTIONS[slug]
  if (slug === 'features') permanentRedirect('/features')
  if (!section) notFound()
  if (slug === 'features') permanentRedirect('/features')

  const payload = await getPayloadClient()
  const articles = await payload.find({
    collection: 'articles',
    where: publishedWhere([{ type: { equals: section.type } }]),
    sort: '-publishedAt',
    limit: 24,
    depth: 1,
  })

  return (
    <div className="py-10">
      <p className="kicker">Section</p>
      <h1 className="headline border-b border-ink pb-4 text-6xl">{section.title}</h1>
      {section.note && <p className="kicker mt-3 text-neutral-500">{section.note}</p>}
      <AdSlot slot="category-top" />
      <div className="grid gap-x-8 md:grid-cols-2 lg:grid-cols-3">
        {articles.docs.map((a) => (
          <ArticleCard key={a.id} article={a} />
        ))}
      </div>
      {articles.docs.length === 0 && <p className="kicker">Nothing here yet.</p>}
    </div>
  )
}
