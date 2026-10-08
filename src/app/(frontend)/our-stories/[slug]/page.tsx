/**
 * our-stories/[slug]/page.tsx
 * /our-stories/people and /our-stories/juu-ya-mawe: the stories of one Our Stories
 * sub-category, newest first. (The Tech Story and The Sports Feature live under Tech and
 * Sports, and the Our Stories menu links to them.)
 */
import { SectionFeed } from '@/components/SectionFeed'

export const dynamic = 'force-dynamic'

export default async function OurStoriesSubPage({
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
      <SectionFeed section="our-stories" slug={slug} page={Math.max(1, Number(sp.page) || 1)} />
    </div>
  )
}
