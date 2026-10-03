import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
const timeCheck = (v: unknown) => HHMM.test(String(v)) || 'Use 24-hour HH:mm, e.g. 14:30'

export const FetchWindows: CollectionConfig = {
  slug: 'fetch-windows',
  labels: { singular: 'Fetch window', plural: 'Fetch windows' },
  admin: {
    useAsTitle: 'label',
    defaultColumns: [
      'label',
      'repeat',
      'date',
      'startTime',
      'endTime',
      'intervalMinutes',
      'estimatedCalls',
      'active',
    ],
    group: 'Scores',
    description: 'Times are Nairobi time (EAT). The API is only called inside these windows.',
  },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeChange: [
      ({ data }) => {
        if (HHMM.test(data.startTime) && HHMM.test(data.endTime) && data.intervalMinutes > 0) {
          const span = toMin(data.endTime) - toMin(data.startTime)
          data.estimatedCalls = span > 0 ? Math.floor((span - 1) / data.intervalMinutes) + 1 : 0
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'label',
      type: 'text',
      required: true,
      admin: { description: 'e.g. "Champions League night" or "Weekend afternoons"' },
    },
    {
      name: 'repeat',
      type: 'select',
      required: true,
      defaultValue: 'once',
      options: [
        { label: 'One specific date', value: 'once' },
        { label: 'Repeats weekly on chosen days', value: 'weekly' },
      ],
    },
    {
      name: 'date',
      type: 'text',
      label: 'Date (YYYY-MM-DD)',
      admin: { condition: (d) => d?.repeat === 'once' },
      validate: (v: unknown, { siblingData }: { siblingData: Record<string, unknown> }) =>
        siblingData?.repeat === 'once'
          ? /^\d{4}-\d{2}-\d{2}$/.test(String(v ?? '')) || 'Use YYYY-MM-DD, e.g. 2026-10-21'
          : true,
    },
    {
      name: 'days',
      type: 'select',
      hasMany: true,
      admin: { condition: (d) => d?.repeat === 'weekly' },
      options: [
        { label: 'Mon', value: 'mon' },
        { label: 'Tue', value: 'tue' },
        { label: 'Wed', value: 'wed' },
        { label: 'Thu', value: 'thu' },
        { label: 'Fri', value: 'fri' },
        { label: 'Sat', value: 'sat' },
        { label: 'Sun', value: 'sun' },
      ],
    },
    {
      name: 'startTime',
      type: 'text',
      required: true,
      label: 'Start (HH:mm)',
      defaultValue: '12:00',
      validate: timeCheck,
    },
    {
      name: 'endTime',
      type: 'text',
      required: true,
      label: 'End (HH:mm)',
      defaultValue: '22:00',
      validate: timeCheck,
    },
    {
      name: 'intervalMinutes',
      type: 'number',
      required: true,
      min: 1,
      defaultValue: 10,
      label: 'Call every (minutes)',
      admin: { description: 'If windows overlap, the shortest interval wins.' },
    },
    {
      name: 'estimatedCalls',
      type: 'number',
      admin: {
        readOnly: true,
        description: 'Calls this window uses per day. Compare with your daily cap.',
      },
    },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
}
