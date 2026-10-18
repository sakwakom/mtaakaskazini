/**
 * teams-sync/actions.ts
 * Staff action: syncs the teams of one API competition (one call). Only editors and admins may run
 * it. Refuses seasons the plan does not allow (2022 to 2024 on the free plan) before spending a call.
 */
'use server'

import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { getPayloadClient } from '@/lib/articles'
import { budget, PlanError, planBlocked } from '@/lib/apiFootball'
import { syncTeams } from '@/lib/apiTeams'
import { go } from '@/lib/quizNav'

export async function syncCompetitionTeams(form: FormData) {
  const back = '/admin/collections/competitions'
  if (!isEditorOrAdmin(await getCurrentUser())) go(back, 'Only editors and admins can sync teams.')
  const key = process.env.FOOTBALL_API_KEY
  if (!key) go(back, 'FOOTBALL_API_KEY is not set.')

  const payload = await getPayloadClient()
  const c: any = await payload
    .findByID({
      collection: 'competitions',
      id: Number(form.get('competitionId')),
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  if (!c?.apiLeagueId || !c?.apiSeason)
    go(back, 'Set the API league ID and season on this competition first.')
  if (await planBlocked()) go(back, 'The plan refused a request earlier today. Try again tomorrow.')

  const b = await budget()
  if (b.used >= b.limit) go(back, 'The daily call limit is used up.')
  try {
    const r = await syncTeams(b, key, c.apiLeagueId, c.apiSeason)
    go(
      back,
      `Teams synced: ${r.teams} returned, ${r.created} created, ${r.linked} linked, ${r.logosAdded} logos added, ${r.untouched} unchanged.`,
    )
  } catch (err) {
    go(
      back,
      err instanceof PlanError
        ? `Plan refused: ${err.message}`
        : `Sync failed: ${String(err).slice(0, 180)}`,
    )
  }
}
