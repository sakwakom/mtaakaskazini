/**
 * Competitions.ts
 * Leagues and tournaments (one record per season, e.g. "Premier League 2026/27"). Source is
 * Manual (staff enter scores) or API (fetched automatically, with the API-Football league ID).
 * Points for a win and a draw are set here and used by the standings table.
 * Gender decides the gender given to players auto-created from match events, and which teams a
 * match offers (men's teams for a men's competition, women's for a women's one, both for mixed).
 * ORGANISER is the governing body that runs it (FKF, KRU, KBF...): the ticket platform pages use
 * it to group similar competitions, e.g. all FKF leagues together. It is optional; competitions
 * with none are grouped as "Organiser not set". Spell it the same way every time.
 * Staff with the editor or admin role manage competitions; the public can read them.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'
import { COMPETITION_FORMATS } from '../lib/matchLists'

export const Competitions: CollectionConfig = {
  slug: 'competitions',
  admin: {
    useAsTitle: 'name',
    defaultColumns: [
      'name',
      'season',
      'gender',
      'format',
      'organiser',
      'sport',
      'source',
      'active',
    ],
    listSearchableFields: ['name', 'country', 'organiser'],
    group: 'Scores',
  },
  access: {
    read: () => true,
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (typeof data?.organiser === 'string')
          data.organiser = data.organiser.trim().replace(/\s+/g, ' ')
        return data
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: { description: 'e.g. Premier League 2026/27, Nairobi County Cup' },
    },
    { name: 'sport', type: 'relationship', relationTo: 'sports', required: true },
    { name: 'country', type: 'text', index: true },
    {
      name: 'organiser',
      type: 'text',
      index: true,
      label: 'Organiser (governing body)',
      admin: {
        description:
          'Who runs the competition, e.g. FKF, KRU, KBF. Used to group similar competitions together (all FKF leagues, for example). Spell it the same way every time. Optional.',
      },
    },
    {
      name: 'format',
      type: 'select',
      defaultValue: 'league',
      index: true,
      options: COMPETITION_FORMATS,
    },
    {
      name: 'gender',
      type: 'select',
      defaultValue: 'men',
      index: true,
      options: [
        { label: 'Men', value: 'men' },
        { label: 'Women', value: 'women' },
        { label: 'Mixed', value: 'mixed' },
      ],
      admin: {
        description:
          'Players typed into match events inherit this (men = male, women = female). Mixed leaves gender blank. A match offers only teams of this gender (both for Mixed).',
      },
    },
    {
      name: 'season',
      type: 'text',
      index: true,
      admin: { description: 'e.g. 2026/27. Used on gate reports and for filtering by season.' },
    },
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
