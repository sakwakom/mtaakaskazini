/**
 * author/[id]/page.tsx
 * An author's public page: photo, name, bio, social badges and every story they have
 * published. Shows only public profile details (never the email address). Readers
 * (non-staff accounts) have no author page.
 */
import { notFound } from 'next/navigation'
import { ArticleCard } from '@/components/ArticleCard'
import { SocialLinks } from '@/components/SocialLinks'
import { getPayloadClient, publishedWhere } from '@/lib/articles'

export const dynamic = 'force-dynamic'

export default async function AuthorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const numId = Number(id)
  if (Number.isNaN(numId)) notFound()

  const payload = await getPayloadClient()
  const author = await payload
    .findByID({ collection: 'users', id: numId, depth: 1 })
    .catch(() => null)
  if (!author || author.role === 'reader') notFound()

  const articles = await payload.find({
    collection: 'articles',
    where: publishedWhere([{ author: { equals: author.id } }]),
    sort: '-publishedAt',
    limit: 30,
    depth: 1,
  })

  const avatar = typeof author.avatar === 'object' && author.avatar ? author.avatar.url : null

  return (
    <div className="py-10">
      <div className="flex flex-col gap-6 border-b border-ink pb-6 sm:flex-row sm:items-center">
        {avatar && (
          <img src={avatar} alt={author.name} className="h-24 w-24 rounded-full object-cover" />
        )}
        <div>
          <p className="kicker">Author</p>
          <h1 className="headline text-5xl">{author.name}</h1>
          {author.bio && <p className="mt-2 max-w-2xl text-neutral-700">{author.bio}</p>}
          <div className="mt-3">
            <SocialLinks user={author} />
          </div>
        </div>
      </div>

      <p className="kicker mt-6">{articles.totalDocs} stories</p>
      <div className="grid gap-x-8 md:grid-cols-2 lg:grid-cols-3">
        {articles.docs.map((a) => (
          <ArticleCard key={a.id} article={a} />
        ))}
      </div>
    </div>
  )
}
