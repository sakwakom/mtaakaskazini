import type { GlobalConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

export const LivescoreSettings: GlobalConfig = {
  slug: 'livescore-settings',
  label: 'Livescore settings',
  admin: { group: 'Scores' },
  access: {
    read: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
  },
  fields: [
    { name: 'enabled', type: 'checkbox', defaultValue: true, label: 'Automatic API fetching on' },
    {
      name: 'dailyLimit',
      type: 'number',
      defaultValue: 90,
      min: 1,
      admin: {
        description:
          'Hard cap per day. Keep it below your plan limit (100 on free) to leave a safety margin.',
      },
    },
    { name: 'usageDate', type: 'text', admin: { readOnly: true } },
    {
      name: 'usageCount',
      type: 'number',
      admin: { readOnly: true, description: 'API calls used today' },
    },
    {
      name: 'lastFetchAt',
      type: 'date',
      admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
    },
    { name: 'lastResult', type: 'text', admin: { readOnly: true } },
    {
      name: 'planBlockedDate',
      type: 'text',
      admin: {
        readOnly: true,
        description: 'The day the plan last refused a request. Calls stop for that day.',
      },
    },
    { name: 'planBlockReason', type: 'text', admin: { readOnly: true } },
  ],
}
