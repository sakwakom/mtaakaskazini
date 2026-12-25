/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  isAdmin,
  isAgent,
  isEditorOrAdmin,
  isIndividualAgent,
  isPlayerAgent,
  isPlayerScout,
  isPlayerViewer,
  isSuperAgent,
} from '@/access/roles'
import { idOf } from './auth'
import { getTierLimits } from './tiers'

export type DataEngineFeature =
  | 'video.local_film_room'
  | 'video.ai_cv_sidecar'
  | 'video.sandbox_one_off'
  | 'reports.pdf_export'
  | 'reports.csv_export'
  | 'competition.auto_publish'
  | 'privacy.anonymize_minors'

export type DataEngineRole =
  | 'admin'
  | 'editor'
  | 'super-agent'
  | 'team-agent'
  | 'individual-agent'
  | 'player-scout'
  | 'player-agent'
  | 'player-viewer'

export interface AccessDecision {
  allowed: boolean
  reason?: string
  role: DataEngineRole | 'none'
}

export function resolvePrimaryDataEngineRole(user: any): DataEngineRole | 'none' {
  if (!user) return 'none'
  if (isAdmin(user)) return 'admin'
  if (isEditorOrAdmin(user)) return 'editor'
  if (isSuperAgent(user)) return 'super-agent'
  if (isAgent(user) && !isIndividualAgent(user)) return 'team-agent'
  if (isIndividualAgent(user)) return 'individual-agent'
  if (isPlayerScout(user)) return 'player-scout'
  if (isPlayerAgent(user)) return 'player-agent'
  if (isPlayerViewer(user)) return 'player-viewer'
  return 'none'
}

export function hasFeatureAccess(
  user: any,
  feature: DataEngineFeature,
  opts?: { competition?: any },
): boolean {
  if (!user) return false
  if (isEditorOrAdmin(user)) return true

  const limits = getTierLimits(user)
  switch (feature) {
    case 'video.local_film_room':
      return isAgent(user)
    case 'video.sandbox_one_off':
      return isIndividualAgent(user) || isAgent(user)
    case 'video.ai_cv_sidecar':
      return isAgent(user) && (limits.tier === 'pro' || limits.tier === 'enterprise' || Number(user?.creditBalance ?? 0) > 0)
    case 'reports.csv_export':
      return isAgent(user) && limits.canExportCsv
    case 'reports.pdf_export':
      return isAgent(user) && limits.canExportPdf
    case 'competition.auto_publish':
      return Boolean(opts?.competition?.autoPublishOnComplete)
    case 'privacy.anonymize_minors':
      return Boolean(opts?.competition?.anonymizeMinorsPublic)
    default:
      return false
  }
}

export interface VideoAclContext {
  user: any
  match: any
  acceptedInvites?: any[]
  overseenAgentIds?: (string | number)[]
  ownedCompIds?: (string | number)[]
}

/**
 * RBAC + per-video ACL check:
 * - Admin/Editor: full access across all competitions & teams (including ongoing reviews).
 * - Super Agent: own matches, overseen Team Agents' matches, or owned competition matches.
 * - Team Agent: own/home/away assigned matches, or explicit `assignedAgents` on the match,
 *   unless restricted by an invite's `accessScope: 'selected-matches'` + `allowedMatches`.
 * - Individual Agent: own `isSandbox` (or created) matches only.
 * - Player Viewer: denied full match workspace (must use clip-scoped endpoint).
 */
export function evaluateMatchVideoAccess(ctx: VideoAclContext): AccessDecision {
  const { user, match, acceptedInvites = [], overseenAgentIds = [], ownedCompIds = [] } = ctx
  const role = resolvePrimaryDataEngineRole(user)
  if (!user || !match || role === 'none') {
    return { allowed: false, reason: 'Authentication and Data Engine role required.', role }
  }

  if (role === 'admin' || role === 'editor') {
    return { allowed: true, role }
  }

  if (role === 'player-viewer' || role === 'player-scout' || role === 'player-agent') {
    return {
      allowed: false,
      reason:
        role === 'player-viewer'
          ? 'Player viewers can only view their own tagged clips.'
          : 'Commercial scout and agent accounts have read-only Lab visuals access, not video-tagging pipelines.',
      role,
    }
  }

  const uid = String(user.id)
  const matchId = String(match.id)
  const createdBy = idOf(match.createdBy)
  const homeAgent = idOf(match.homeAgent)
  const awayAgent = idOf(match.awayAgent)
  const assignedAgents = Array.isArray(match.assignedAgents)
    ? match.assignedAgents.map(idOf).filter(Boolean).map(String)
    : []

  const isDirectOwner =
    (createdBy != null && String(createdBy) === uid) ||
    (homeAgent != null && String(homeAgent) === uid) ||
    (awayAgent != null && String(awayAgent) === uid)

  if (role === 'individual-agent') {
    if (isDirectOwner) return { allowed: true, role }
    return { allowed: false, reason: 'Individual agents can only access their own video analyses.', role }
  }

  if (role === 'super-agent') {
    if (isDirectOwner || assignedAgents.includes(uid)) return { allowed: true, role }
    const agentSet = new Set(overseenAgentIds.map(String))
    if (
      (createdBy != null && agentSet.has(String(createdBy))) ||
      (homeAgent != null && agentSet.has(String(homeAgent))) ||
      (awayAgent != null && agentSet.has(String(awayAgent)))
    ) {
      return { allowed: true, role }
    }
    const acId = idOf(match.agentCompetition)
    if (acId != null && ownedCompIds.some((c) => String(c) === String(acId))) {
      return { allowed: true, role }
    }
    return { allowed: false, reason: 'Not within Super Agent competition or overseen team scope.', role }
  }

  // Team Agent: check invite-level per-video restriction first if bound to this competition
  const acId = idOf(match.agentCompetition)
  if (acId != null) {
    const compInvites = acceptedInvites.filter(
      (inv) => String(idOf(inv?.agentCompetition)) === String(acId),
    )
    const restricted = compInvites.find((inv) => inv?.accessScope === 'selected-matches')
    if (restricted) {
      const allowedSet = new Set(
        (Array.isArray(restricted.allowedMatches) ? restricted.allowedMatches : [])
          .map(idOf)
          .filter(Boolean)
          .map(String),
      )
      if (!allowedSet.has(matchId) && !assignedAgents.includes(uid) && !isDirectOwner) {
        return {
          allowed: false,
          reason: 'Super Agent has restricted your access to selected match videos only.',
          role,
        }
      }
    }
  }

  if (isDirectOwner || assignedAgents.includes(uid)) {
    return { allowed: true, role }
  }

  return { allowed: false, reason: 'Not assigned to this match video.', role }
}

export function shouldAutoPublishCompetition(competition: any): boolean {
  return Boolean(competition?.autoPublishOnComplete)
}
