/**
 * sports/page.tsx
 * /sports: every published sports story (Sports and all its sub-categories), newest first, with a
 * left sidebar of the next matches, recent results and the Kenya Premier League and Women Premier
 * League top 5. On phones the sidebar stacks above the stories.
 */
import { PageCharts } from '@/components/PageCharts'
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
        <PageCharts page="sports" slot="sidebar" className="mt-6" />
      </aside>
      <div className="min-w-0">
        <PageCharts page="sports" slot="top" className="mb-8" />
        <SectionFeed section="sports" page={Math.max(1, Number(sp.page) || 1)} />
        <PageCharts page="sports" slot="middle" className="mt-8" />
        <PageCharts page="sports" slot="bottom" className="mt-8" />
      </div>
    </div>
  )
}
