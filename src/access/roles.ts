
import type { User } from '../payload-types'

export const isEditorOrAdmin = (user?: User | null) =>
  !!user && (user.role === 'editor' || user.role === 'admin')

export const isStaff = (user?: User | null) =>
  !!user && ['author', 'editor', 'admin'].includes(user.role)