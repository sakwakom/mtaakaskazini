/**
 * sports/page.tsx
 * /sports: every published sports story (Sports and all its sub-categories), newest first.
 */
import { SectionFeed } from '@/components/SectionFeed'

export const dynamic = 'force-dynamic'

export default async function SportsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const sp = await searchParams
  return <SectionFeed section="sports" page={Math.max(1, Number(sp.page) || 1)} />
}
