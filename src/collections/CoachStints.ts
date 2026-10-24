/**
 * CoachStints.ts
 * One row per spell a coach has at a team: the team, the coach, their role (head coach, caretaker
 * or assistant), the day they started and, when it ended, the day they left and why (dismissed,
 * resigned, mutual consent, contract ended, left for another job, interim spell ended, other). A
 * stint with no end date is ongoing. A team can have as many stints as it needs, including
 * several in one season. This is the source of the coach tracking on /sports/coaches: days served,
 * ongoing and fired coaches, and how often each team changes coach.
 * Rules, all checked on save: the start date is required and cannot be in the future; the end date
 * must be after the start date and not in the future; an ended stint needs a reason; "Interim
 * spell ended" is only for caretakers; and a team cannot have two head coach or caretaker stints
 * that overlap (a same-day handover is fine, because days served is the end date minus the start
 * date). Assistants may overlap anyone. Dates are day-only, read in Nairobi time.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { COACH_ROLES, END_REASONS, HEAD_ROLES, labelOf } from '../lib/coachLists'
import { safeHttp } from '../lib/events'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const nairobiDay = (v: unknown): string | null => {
  if (!v) return null
  const d = new Date(String(v))
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
}
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
const FAR = '9999-12-31' // "still in post" when comparing days

/** The saved version of a stint (for partial updates), or null. */
async function saved(req: any, id: unknown): Promise<any> {
  if (!id) return null
  return req.payload
    .findByID({ collection: 'coach-stints', id, depth: 0, overrideAccess: true })
    .catch(() => null)
}

async function startRule(v: unknown, { siblingData, req, id }: any): Promise<string | true> {
  const start = nairobiDay(v)
  if (!start) return 'Enter the day the coach started.'
  if (start > today())
    return 'The start date cannot be in the future. Add the stint when the coach actually starts.'

  const cur = id ? await saved(req, id) : null
  const pick = (k: string) => (siblingData?.[k] !== undefined ? siblingData[k] : cur?.[k])
  const team = idOf(pick('team'))
  if (!team || !HEAD_ROLES.includes(String(pick('role')))) return true

  // a team has one head coach or caretaker at a time: [start, end) must not overlap another one
  const end = nairobiDay(pick('endDate')) ?? FAR
  const res: any = await req.payload.find({
    collection: 'coach-stints',
    where: {
      and: [
        { team: { equals: team } },
        { role: { in: HEAD_ROLES } },
        ...(id ? [{ id: { not_equals: id } }] : []),
      ],
    },
    limit: 500,
    pagination: false,
    depth: 1,
    overrideAccess: true,
  })
  for (const o of res.docs ?? []) {
    const os = nairobiDay(o.startDate)
    const oe = nairobiDay(o.endDate) ?? FAR
    if (os && os < end && start < oe) {
      const who = o.coach && typeof o.coach === 'object' ? o.coach.name : 'Another coach'
      const where = o.team && typeof o.team === 'object' ? o.team.name : 'this team'
      return `${who} is already recorded as ${labelOf(COACH_ROLES, o.role).toLowerCase()} of ${where} from ${os} ${oe === FAR ? 'and is still in post' : `to ${oe}`}. End that stint first, or correct the dates (a handover on the same day is allowed).`
    }
  }
  return true
}

async function endRule(v: unknown, { siblingData, req, id }: any): Promise<string | true> {
  if (!v) return true
  const end = nairobiDay(v)
  if (!end) return 'Enter a valid date.'
  if (end > today()) return 'The end date cannot be in the future.'
  const cur = id ? await saved(req, id) : null
  const start = nairobiDay(
    siblingData?.startDate !== undefined ? siblingData.startDate : cur?.startDate,
  )
  if (start && end <= start) return 'The end date must be after the start date.'
  return true
}

async function reasonRule(v: unknown, { siblingData, req, id }: any): Promise<string | true> {
  const cur = id ? await saved(req, id) : null
  const pick = (k: string) => (siblingData?.[k] !== undefined ? siblingData[k] : cur?.[k])
  if (!pick('endDate')) return true
  const val = v !== undefined ? v : cur?.endReason
  if (!val) return 'Choose why the stint ended.'
  if (!END_REASONS.some((r) => r.value === val)) return 'Choose one of the listed reasons.'
  if (val === 'interim-ended' && pick('role') !== 'caretaker')
    return 'Only a caretaker spell can end as "Interim spell ended".'
  return true
}

export const CoachStints: CollectionConfig = {
  slug: 'coach-stints',
  labels: { singular: 'Coach stint', plural: 'Coach stints' },
  admin: {
    useAsTitle: 'label',
    defaultColumns: ['label', 'role', 'startDate', 'endDate', 'endReason'],
    listSearchableFields: ['label'],
    group: 'Scores',
    description:
      'One row per spell a coach has at a team. Leave the end date empty while the coach is still in post. A team can have several stints in a season.',
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      async ({ data, originalDoc, req }) => {
        if (!data) return data
        // no end date means the stint is ongoing, so there is no reason yet
        const end = data.endDate !== undefined ? data.endDate : originalDoc?.endDate
        if (!end) data.endReason = null
        // a readable title, e.g. "Jane Doe at Gor Mahia"
        const coachId = idOf(data.coach ?? originalDoc?.coach)
        const teamId = idOf(data.team ?? originalDoc?.team)
        if (coachId && teamId) {
          const [c, t]: any[] = await Promise.all([
            req.payload
              .findByID({ collection: 'coaches', id: coachId, depth: 0, overrideAccess: true })
              .catch(() => null),
            req.payload
              .findByID({ collection: 'teams', id: teamId, depth: 0, overrideAccess: true })
              .catch(() => null),
          ])
          if (c && t) data.label = `${c.name} at ${t.name}`
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'label', type: 'text', admin: { hidden: true } },
    {
      name: 'team',
      type: 'relationship',
      relationTo: 'teams',
      required: true,
      index: true,
    },
    {
      name: 'coach',
      type: 'relationship',
      relationTo: 'coaches',
      required: true,
      index: true,
      admin: { description: 'Pick the coach, or use Create new to add one.' },
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'head-coach',
      index: true,
      options: COACH_ROLES,
      admin: {
        description:
          'A team has one head coach or caretaker at a time. Assistants can overlap anyone.',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'startDate',
          type: 'date',
          required: true,
          index: true,
          label: 'Started',
          admin: { date: { pickerAppearance: 'dayOnly' } },
          validate: startRule as any,
        },
        {
          name: 'endDate',
          type: 'date',
          index: true,
          label: 'Left (leave empty while in post)',
          admin: {
            date: { pickerAppearance: 'dayOnly' },
            description:
              'The day the coach left. Days served is this date minus the start date, so a same-day handover counts the day once.',
          },
          validate: endRule as any,
        },
      ],
    },
    {
      name: 'endReason',
      type: 'select',
      label: 'Why the stint ended',
      index: true,
      options: END_REASONS,
      admin: { condition: (d) => Boolean(d?.endDate) },
      validate: reasonRule as any,
    },
    {
      name: 'note',
      type: 'text',
      admin: { description: 'Optional, e.g. "Appointed after five games without a win".' },
    },
    {
      name: 'sourceUrl',
      type: 'text',
      label: 'Source link (optional)',
      admin: { description: 'A link to the announcement, so the dates can be checked.' },
      validate: (v: unknown) =>
        !String(v ?? '').trim() || safeHttp(v) ? true : 'Use a full link starting with https://',
    },
  ],
}
