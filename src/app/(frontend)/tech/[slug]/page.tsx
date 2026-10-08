/**
 * tech/[slug]/page.tsx
 * /tech/startup-news, /tech/tech-policy, /tech/the-tech-story, /tech/tech-analyst,
 * /tech/reviews: the stories of one tech sub-category.
 */
import { SectionFeed } from '@/components/SectionFeed'

export const dynamic = 'force-dynamic'

export default async function TechSubPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const { slug } = await params
  const sp = await searchParams
  return (
    <div className="py-8">
      <SectionFeed section="tech" slug={slug} page={Math.max(1, Number(sp.page) || 1)} />
    </div>
  )
}
