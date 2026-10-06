/**
 * quizAccess.ts
 * Server helpers: find a user's quiz profile, require "logged in + verified email + quiz
 * profile" before playing or creating, and decide who may manage a quiz or series (the
 * owner, a manager of its organisation, or an editor/admin).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from './articles'
import { getCurrentUser } from './auth'
import { isEditorOrAdmin } from '@/access/roles'

export const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
export const sameId = (a: any, b: any) =>
  a != null && b != null && String(idOf(a)) === String(idOf(b))

export async function getPlayerFor(userId: any): Promise<any | null> {
  const payload = await getPayloadClient()
  const r = await payload.find({
    collection: 'quiz-players',
    where: { user: { equals: userId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return (r.docs[0] as any) ?? null
}

export async function requirePlayer(): Promise<
  { ok: true; user: any; player: any } | { ok: false; message: string }
> {
  const user: any = await getCurrentUser()
  if (!user) return { ok: false, message: 'Please log in first.' }
  if (!user._verified) return { ok: false, message: 'Please verify your email first.' }
  const player = await getPlayerFor(user.id)
  if (!player)
    return {
      ok: false,
      message: 'Create your quiz profile first: two names, a username and a phone number.',
    }
  return { ok: true, user, player }
}

export async function canManageDoc(user: any, doc: any): Promise<boolean> {
  if (!user || !doc) return false
  if (isEditorOrAdmin(user)) return true
  if (sameId(doc.owner, user.id)) return true
  const orgId = idOf(doc.organisation)
  if (!orgId) return false
  const payload = await getPayloadClient()
  const org: any = await payload
    .findByID({ collection: 'quiz-orgs', id: orgId, depth: 0, overrideAccess: true })
    .catch(() => null)
  return !!org && (org.managers ?? []).some((m: any) => sameId(m, user.id))
}

export async function managedOrgs(user: any): Promise<{ id: number; name: string }[]> {
  const payload = await getPayloadClient()
  const r = await payload.find({
    collection: 'quiz-orgs',
    where: isEditorOrAdmin(user) ? {} : { managers: { equals: user.id } },
    limit: 200,
    depth: 0,
    overrideAccess: true,
  })
  return (r.docs as any[]).map((o) => ({ id: o.id, name: o.name }))
}
