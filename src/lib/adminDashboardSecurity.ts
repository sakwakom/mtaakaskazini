import { isEditorOrAdmin, isStaff } from '@/access/roles'
import type { MatrixEntity } from './adminMatrix'

export const STAFF_LOOKUP_SORT_FIELDS: Record<string, string> = {
  sports: 'name',
  competitions: 'name',
  teams: 'name',
  'squad-players': 'name',
  categories: 'title',
  tags: 'title',
  stadiums: 'name',
  referees: 'name',
  coaches: 'name',
  'coach-stints': 'createdAt',
  lineups: 'createdAt',
  matches: 'label',
  articles: 'title',
  visuals: 'title',
  'past-categories': 'name',
  'injury-types': 'name',
  'job-niches': 'name',
  jobs: 'title',
  events: 'title',
  'startup-niches': 'name',
  startups: 'name',
  'startup-raises': 'createdAt',
  'ticket-platforms': 'name',
  'stream-platforms': 'name',
  'jersey-brands': 'name',
  jerseys: 'name',
  media: 'alt',
  'quiz-orgs': 'name',
  'quiz-series': 'title',
  'quiz-themes': 'name',
  polls: 'title',
  'agent-competitions': 'name',
  'agent-matches': 'createdAt',
  'sponsorship-deals': 'createdAt',
  'gate-reports': 'createdAt',
  'call-ups': 'createdAt',
  'fetch-windows': 'name',
  'live-entries': 'createdAt',
}

export const EDITOR_LOOKUP_SORT_FIELDS: Record<string, string> = {
  ads: 'title',
  offers: 'title',
  newsletters: 'subject',
  quizzes: 'title',
  'quiz-questions': 'createdAt',
}

export function resolveLookupCollection(
  collection: string | null | undefined,
  user: Parameters<typeof isStaff>[0],
):
  | { ok: true; collection: string; sortField: string }
  | { ok: false; status: 400 | 401 | 403; error: string } {
  if (!user) {
    return { ok: false, status: 401, error: 'Unauthorized' }
  }
  if (!isStaff(user)) {
    return { ok: false, status: 403, error: 'Forbidden' }
  }
  if (!collection) {
    return { ok: false, status: 400, error: 'Missing collection' }
  }

  if (Object.prototype.hasOwnProperty.call(STAFF_LOOKUP_SORT_FIELDS, collection)) {
    return {
      ok: true,
      collection,
      sortField: STAFF_LOOKUP_SORT_FIELDS[collection],
    }
  }

  if (Object.prototype.hasOwnProperty.call(EDITOR_LOOKUP_SORT_FIELDS, collection)) {
    if (!isEditorOrAdmin(user)) {
      return { ok: false, status: 403, error: 'Forbidden' }
    }
    return {
      ok: true,
      collection,
      sortField: EDITOR_LOOKUP_SORT_FIELDS[collection],
    }
  }

  return { ok: false, status: 400, error: 'Unknown or disallowed collection' }
}

export function parseMatrixFilters(
  searchParams: URLSearchParams,
  entity: Pick<MatrixEntity, 'filters'>,
):
  | { ok: true; where: Record<string, unknown>; filters: Record<string, string> }
  | { ok: false; invalidField: string } {
  const allowed = new Set((entity.filters ?? []).map((f) => f.field))
  const where: Record<string, unknown> = {}
  const filters: Record<string, string> = {}

  for (const [key, val] of searchParams.entries()) {
    if (!key.startsWith('f_') || !val) continue
    let field = key.slice(2)
    let operator: 'equals' | 'greater_than_equal' | 'less_than_equal' = 'equals'

    if (field.endsWith('_gte')) {
      field = field.slice(0, -4)
      operator = 'greater_than_equal'
    } else if (field.endsWith('_lte')) {
      field = field.slice(0, -4)
      operator = 'less_than_equal'
    }

    if (!allowed.has(field)) {
      return { ok: false, invalidField: field }
    }

    filters[field] = val
    if (val === 'true') where[field] = { equals: true }
    else if (val === 'false') where[field] = { equals: false }
    else if (operator !== 'equals') where[field] = { [operator]: val }
    else where[field] = { equals: val }
  }

  return { ok: true, where, filters }
}

export function validateMatrixSort(
  sortParam: string | null | undefined,
  entity: Pick<MatrixEntity, 'defaultColumns'>,
): string | null {
  const raw = (sortParam || '-createdAt').trim()
  const field = raw.startsWith('-') ? raw.slice(1) : raw
  const allowed = new Set(['createdAt', 'updatedAt', 'id', ...entity.defaultColumns])
  return allowed.has(field) ? raw : null
}
