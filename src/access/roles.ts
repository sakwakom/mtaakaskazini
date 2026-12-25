import type { User } from '../payload-types'

type RoleUser = (User & {
  roles?: string[] | null
  verifiedAgent?: boolean | null
  agentTier?: string | null
  departments?: string[] | null
}) | null | undefined

export const hasRole = (user: RoleUser, role: string): boolean =>
  !!user && (user.role === role || (Array.isArray(user.roles) && user.roles.includes(role)))

export const isAdmin = (user?: RoleUser) => hasRole(user, 'admin')

export const isEditorOrAdmin = (user?: RoleUser) =>
  !!user && (hasRole(user, 'editor') || hasRole(user, 'admin'))

export const isStaff = (user?: RoleUser) =>
  !!user && (hasRole(user, 'author') || hasRole(user, 'editor') || hasRole(user, 'admin'))

export const isIndividualAgent = (user?: RoleUser) =>
  !!user && hasRole(user, 'individual-agent')

export const isPlayerViewer = (user?: RoleUser) =>
  !!user && hasRole(user, 'player-viewer')

export const isPlayerScout = (user?: RoleUser) =>
  !!user && hasRole(user, 'player-scout')

export const isPlayerAgent = (user?: RoleUser) =>
  !!user && hasRole(user, 'player-agent')

export const isCommercialScoutingUser = (user?: RoleUser) =>
  !!user && (hasRole(user, 'player-scout') || hasRole(user, 'player-agent'))

export const isAgent = (user?: RoleUser) =>
  !!user &&
  (hasRole(user, 'team-agent') ||
    hasRole(user, 'super-agent') ||
    hasRole(user, 'individual-agent') ||
    isEditorOrAdmin(user))

export const canAccessLabVisuals = (user?: RoleUser) =>
  !!user && (isAgent(user) || isCommercialScoutingUser(user))

export const isSuperAgent = (user?: RoleUser) =>
  !!user && (hasRole(user, 'super-agent') || isEditorOrAdmin(user))

export const isVerifiedAgent = (user?: RoleUser) =>
  !!user && (Boolean(user.verifiedAgent) || isEditorOrAdmin(user))
// Department-level access
export const isSportsStaff = (user?: RoleUser) => {
  if (!user) return false
  if (isAdmin(user)) return true
  if (!isStaff(user)) return false
  return Array.isArray(user.departments) && user.departments.includes('sports')
}

export const isTechStaff = (user?: RoleUser) => {
  if (!user) return false
  if (isAdmin(user)) return true
  if (!isStaff(user)) return false
  return Array.isArray(user.departments) && user.departments.includes('tech')
}