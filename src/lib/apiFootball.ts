/**
 * apiFootball.ts
 * The single place that talks to API-Football. Every call is made through callApi(), which:
 *  - counts the call against the daily cap BEFORE sending it,
 *  - detects "plan" errors (the free plan refusing a season, date or endpoint) and remembers them
 *    for the rest of the day, so the cap is not wasted on requests that will be refused again,
 *  - returns the response array, or throws a clear error for anything else.
 * Manual data is never overwritten by this module; callers decide what to fill in.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from './articles'
import { todayNairobi } from './livescore'

export const API = 'https://v3.football.api-sports.io'

export type Budget = { used: number; limit: number; spend: () => Promise<void> }

/** Loads today's usage, and returns a spend() that counts one call and saves it. */
export async function budget(): Promise<Budget> {
  const payload = await getPayloadClient()
  const s = (await payload.findGlobal({ slug: 'livescore-settings', overrideAccess: true })) as any
  const date = todayNairobi()
  const used = s.usageDate === date ? (s.usageCount ?? 0) : 0
  const b: Budget = {
    used,
    limit: s.dailyLimit ?? 90,
    spend: async () => {
      b.used++
      await payload.updateGlobal({
        slug: 'livescore-settings',
        data: { usageDate: date, usageCount: b.used, lastFetchAt: new Date().toISOString() },
        overrideAccess: true,
      })
    },
  }
  return b
}

/** True when the plan refused this request today (remembered in the settings for the day). */
export async function planBlocked(): Promise<boolean> {
  const payload = await getPayloadClient()
  const s = (await payload.findGlobal({ slug: 'livescore-settings', overrideAccess: true })) as any
  return s.planBlockedDate === todayNairobi()
}

async function rememberPlanBlock(reason: string) {
  const payload = await getPayloadClient()
  await payload.updateGlobal({
    slug: 'livescore-settings',
    data: { planBlockedDate: todayNairobi(), planBlockReason: reason.slice(0, 250) },
    overrideAccess: true,
  })
}

/**
 * One API call. Spends from the budget first. A plan refusal is saved and thrown as PlanError, so
 * the caller can stop cleanly. Any other error is thrown as a normal Error.
 */
export async function callApi(b: Budget, key: string, path: string): Promise<any[]> {
  if (b.used >= b.limit) throw new Error('daily call limit reached')
  if (await planBlocked()) throw new PlanError('the plan refused a request earlier today')
  await b.spend()

  const res = await fetch(`${API}/${path}`, {
    headers: { 'x-apisports-key': key },
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`API returned ${res.status}`)
  const json = await res.json()
  const errs = json.errors
  const messages = errs ? (Array.isArray(errs) ? errs : Object.values(errs)) : []
  const plan = messages.find((m: any) => /plan|subscription/i.test(String(m)))
  if (plan) {
    await rememberPlanBlock(String(plan))
    throw new PlanError(String(plan))
  }
  if (messages.length) throw new Error(`API error: ${JSON.stringify(errs).slice(0, 200)}`)
  return json.response ?? []
}

export class PlanError extends Error {}
