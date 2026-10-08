/**
 * sports/[slug]/page.tsx
 * /sports/football, /sports/the-analyst ...: the stories of one sports sub-category.
 */
import { SectionFeed } from '@/components/SectionFeed'

export const dynamic = 'force-dynamic'

export default async function SportsSubPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const { slug } = await params
  const sp = await searchParams
  return <SectionFeed section="sports" slug={slug} page={Math.max(1, Number(sp.page) || 1)} />
}
