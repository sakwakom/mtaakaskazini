/**
 * sports/page.tsx
 * /sports: every published sports story (Sports and all its sub-categories), newest first, with a
 * left sidebar of the next matches, recent results and the Kenya Premier League and Women Premier
 * League top 5. On phones the sidebar stacks above the stories.
 */
import { SectionFeed } from '@/components/SectionFeed'
import { SportsSidebar } from '@/components/SportsSidebar'

export const dynamic = 'force-dynamic'

export default async function SportsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const sp = await searchParams
  return (
    <div className="grid gap-8 py-8 lg:grid-cols-[300px_minmax(0,1fr)]">
      <aside>
        <SportsSidebar />
      </aside>
      <div className="min-w-0">
        <SectionFeed section="sports" page={Math.max(1, Number(sp.page) || 1)} />
      </div>
    </div>
  )
}
