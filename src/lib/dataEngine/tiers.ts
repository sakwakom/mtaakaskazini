import type { Payload } from 'payload'
import { isEditorOrAdmin } from '@/access/roles'

export type AgentTier = 'free' | 'pro' | 'enterprise'

export interface TierLimits {
  tier: AgentTier
  maxCompetitions: number
  maxInvites: number
  canExportCsv: boolean
  canExportPdf: boolean
  canRequestMainListing: boolean
}

const LIMITS: Record<AgentTier, TierLimits> = {
  free: {
    tier: 'free',
    maxCompetitions: 1,
    maxInvites: 2,
    canExportCsv: false,
    canExportPdf: false,
    canRequestMainListing: false,
  },
  pro: {
    tier: 'pro',
    maxCompetitions: 10,
    maxInvites: 25,
    canExportCsv: true,
    canExportPdf: true,
    canRequestMainListing: true,
  },
  enterprise: {
    tier: 'enterprise',
    maxCompetitions: Infinity,
    maxInvites: Infinity,
    canExportCsv: true,
    canExportPdf: true,
    canRequestMainListing: true,
  },
}

export function isBillingEnforced(): boolean {
  if (process.env.NODE_ENV === 'production') {
    return process.env.ENFORCE_BILLING_QUOTAS !== 'false'
  }
  return process.env.ENFORCE_BILLING_QUOTAS === 'true'
}

export function getTierLimits(user: any): TierLimits {
  if (isEditorOrAdmin(user)) return LIMITS.enterprise
  const raw = String(user?.agentTier ?? 'free').trim().toLowerCase() as AgentTier
  return LIMITS[raw] ?? LIMITS.free
}

export async function canCreateAgentCompetition(
  payload: Payload,
  user: any,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const limits = getTierLimits(user)
  if (!Number.isFinite(limits.maxCompetitions)) return { ok: true }
  const existing = await payload.count({
    collection: 'agent-competitions',
    where: { owner: { equals: user.id } },
    overrideAccess: true,
  })
  if (existing.totalDocs >= limits.maxCompetitions) {
    return {
      ok: false,
      reason: `Your ${limits.tier} plan allows up to ${limits.maxCompetitions} tournament(s). Upgrade to create more.`,
    }
  }
  return { ok: true }
}

export async function canCreateAgentInvite(
  payload: Payload,
  user: any,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const limits = getTierLimits(user)
  if (!Number.isFinite(limits.maxInvites)) return { ok: true }
  const existing = await payload.count({
    collection: 'agent-invites',
    where: {
      and: [
        { createdBy: { equals: user.id } },
        { status: { in: ['pending', 'accepted'] } },
      ],
    },
    overrideAccess: true,
  })
  if (existing.totalDocs >= limits.maxInvites) {
    return {
      ok: false,
      reason: `Your ${limits.tier} plan allows up to ${limits.maxInvites} team agent invite(s). Upgrade to invite more.`,
    }
  }
  return { ok: true }
}