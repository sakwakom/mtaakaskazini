import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

export const Competitions: CollectionConfig = {
  slug: 'competitions',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'sport', 'source', 'active'],
    group: 'Scores',
  },
  access: {
    read: () => true,
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: { description: 'e.g. Premier League, Nairobi County Cup' },
    },
    { name: 'sport', type: 'relationship', relationTo: 'sports', required: true },
    { name: 'country', type: 'text' },
    {
      name: 'source',
      type: 'select',
      defaultValue: 'manual',
      options: [
        { label: 'Manual (I enter the scores)', value: 'manual' },
        { label: 'API (football, fetched automatically)', value: 'api' },
      ],
    },
    {
      name: 'apiLeagueId',
      type: 'number',
      label: 'API-Football league ID',
      admin: {
        condition: (data) => data?.source === 'api',
        description:
          'Premier League = 39, Champions League = 2. Confirm IDs in your API-Football dashboard.',
      },
    },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
}
