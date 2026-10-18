/**
 * Matches.ts
 * Fixtures and results: competition, teams, kickoff, status, score, minute, venue, optional group
 * (for tournament tables), gate charges (free entry or ticket tiers, public) and the staff-only
 * gate collection. "Lock score" stops the API overwriting manual edits. "Goals saved" is set by the
 * API job once a finished API match's goal events have been fetched.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'

const staffOnly = {
  read: ({ req }: any) => isStaff(req.user),
  create: ({ req }: any) => isStaff(req.user),
  update: ({ req }: any) => isStaff(req.user),
}

export const Matches: CollectionConfig = {
  slug: 'matches',
  labels: { singular: 'Match', plural: 'Matches' },
  admin: {
    useAsTitle: 'label',
    defaultColumns: ['label', 'competition', 'status', 'homeScore', 'awayScore', 'kickoff'],
    group: 'Scores',
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data?.home && data?.away) data.label = `${data.home} v ${data.away}`
        if (data?.freeEntry) data.tickets = [] // a free game has no price list
        return data
      },
    ],
  },
  fields: [
    { name: 'label', type: 'text', admin: { hidden: true } },
    { name: 'competition', type: 'relationship', relationTo: 'competitions', required: true },
    {
      name: 'group',
      type: 'text',
      admin: {
        description:
          'Optional, for tournaments with groups, e.g. "Group A". Each group gets its own table.',
      },
    },
    {
      name: 'round',
      type: 'text',
      label: 'Round or gameweek',
      admin: {
        description:
          'e.g. "Gameweek 7", "Round of 16", "Quarter-final". Shown on league and knockout games.',
      },
    },
    { name: 'home', type: 'text', required: true, label: 'Home team / player' },
    { name: 'away', type: 'text', required: true, label: 'Away team / player' },
    {
      name: 'kickoff',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'scheduled',
      options: [
        { label: 'Scheduled', value: 'scheduled' },
        { label: 'Live', value: 'live' },
        { label: 'Half time / break', value: 'halftime' },
        { label: 'Finished', value: 'finished' },
        { label: 'Postponed / cancelled', value: 'postponed' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'homeScore', type: 'number', admin: { position: 'sidebar' } },
    { name: 'awayScore', type: 'number', admin: { position: 'sidebar' } },
    {
      name: 'minute',
      type: 'text',
      admin: { position: 'sidebar', description: "Shown while live, e.g. 67' or Q3 or Set 2" },
    },
    {
      name: 'note',
      type: 'text',
      admin: { description: 'Optional, e.g. "Pens 4-3" or "Sets 6-4, 3-6, 7-5"' },
    },
    { name: 'venue', type: 'text' },

    // Gate charges (public)
    {
      name: 'freeEntry',
      type: 'checkbox',
      defaultValue: false,
      label: 'Free entry',
      admin: { description: 'Tick if there is no gate charge. Clears the ticket tiers.' },
    },
    {
      name: 'tickets',
      type: 'array',
      label: 'Gate charges (KES)',
      admin: {
        condition: (data) => !data?.freeEntry,
        description: 'One row per ticket type, e.g. Normal 200, VIP 500, VVIP 1000.',
      },
      fields: [
        {
          name: 'tier',
          type: 'select',
          required: true,
          options: [
            { label: 'Normal', value: 'Normal' },
            { label: 'VIP', value: 'VIP' },
            { label: 'VVIP', value: 'VVIP' },
            { label: 'Other', value: 'Other' },
          ],
        },
        {
          name: 'customName',
          type: 'text',
          label: 'Name (if Other)',
          admin: { condition: (_d, sibling) => sibling?.tier === 'Other' },
        },
        { name: 'price', type: 'number', required: true, min: 0, label: 'Price (KES)' },
      ],
    },

    // Gate collection (staff only, never public)
    {
      name: 'gateCollection',
      type: 'number',
      min: 0,
      label: 'Total gate collection (KES), staff only',
      access: staffOnly,
      admin: {
        position: 'sidebar',
        description: 'Enter when the team reports. Never shown publicly.',
      },
    },
    {
      name: 'gateNote',
      type: 'text',
      label: 'Gate report note, staff only',
      access: staffOnly,
      admin: { position: 'sidebar', description: 'e.g. "Reported by club treasurer, 25 Oct".' },
    },

    {
      name: 'lockScore',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'Tick to stop the API overwriting your manual edits to this match.',
      },
    },
    {
      name: 'eventsSynced',
      type: 'checkbox',
      defaultValue: false,
      label: 'Goals saved',
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Set by the API job once the goal events were fetched.',
      },
    },
    {
      name: 'hidden',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Hide from the public livescore.' },
    },
    {
      name: 'apiFixtureId',
      type: 'number',
      unique: true,
      index: true,
      admin: { position: 'sidebar', readOnly: true },
    },
  ],
}
