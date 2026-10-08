/**
 * tech/page.tsx
 * /tech: every published tech story (Tech and its sub-categories), newest first.
 */
import { SectionFeed } from '@/components/SectionFeed'

export const dynamic = 'force-dynamic'

export default async function TechPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const sp = await searchParams
  return (
    <div className="py-8">
      <SectionFeed section="tech" page={Math.max(1, Number(sp.page) || 1)} />
    </div>
  )
}
