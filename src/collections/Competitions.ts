/**
 * Competitions.ts
 * Leagues and tournaments (one record per season, e.g. "Premier League 2026/27"). Source is
 * Manual (staff enter scores) or API (fetched automatically, with the API-Football league ID).
 * Points for a win and a draw are set here and used by the standings table.
 */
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
      admin: { description: 'e.g. Premier League 2026/27, Nairobi County Cup' },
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
    {
      name: 'apiSeason',
      type: 'number',
      label: 'API-Football season (year it starts)',
      admin: {
        condition: (data) => data?.source === 'api',
        description: 'e.g. 2026 for the 2026/27 season. Required so only this season is fetched.',
      },
    },
    { name: 'pointsWin', type: 'number', defaultValue: 3, min: 0, label: 'Points for a win' },
    { name: 'pointsDraw', type: 'number', defaultValue: 1, min: 0, label: 'Points for a draw' },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
}
