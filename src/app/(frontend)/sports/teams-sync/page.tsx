/**
 * teams-sync/page.tsx
 * Staff page: one "Sync teams" button per API competition. Each press makes one API call, so the
 * page shows the remaining budget and the last result.
 */
import { notFound } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { getPayloadClient } from '@/lib/articles'
import { FlashNotice } from '@/components/FlashNotice'
import { syncCompetitionTeams } from './actions'

export const dynamic = 'force-dynamic'

export default async function TeamsSync({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string }>
}) {
  if (!isEditorOrAdmin(await getCurrentUser())) notFound()
  const sp = await searchParams
  const payload = await getPayloadClient()
  const comps = (
    await payload.find({
      collection: 'competitions',
      where: { and: [{ source: { equals: 'api' } }, { apiLeagueId: { exists: true } }] },
      limit: 200,
      depth: 0,
    })
  ).docs as any[]

  return (
    <div className="mx-auto max-w-2xl py-10">
      <p className="kicker">Staff only</p>
      <h1 className="headline mb-4 border-b border-ink pb-3 text-5xl">Sync teams</h1>
      <FlashNotice msg={sp.msg} />
      <p className="mb-6 text-neutral-700">
        Each press makes one API call. Logos and API team IDs are filled in only where empty. Your
        manual logos and names are never changed.
      </p>
      {comps.map((c) => (
        <form
          key={c.id}
          action={syncCompetitionTeams}
          className="mb-3 flex flex-wrap items-center justify-between gap-3 border border-rule p-3"
        >
          <input type="hidden" name="competitionId" value={c.id} />
          <div>
            <p className="headline text-xl">{c.name}</p>
            <p className="kicker text-neutral-500">
              League {c.apiLeagueId} · season {c.apiSeason ?? 'not set'}
            </p>
          </div>
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Sync teams</button>
        </form>
      ))}
    </div>
  )
}
