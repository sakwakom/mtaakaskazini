/**
 * Teams.ts
 * Clubs and national sides: name, short name, country, logo and the optional API-Football team ID.
 * Teams are matched to matches by name (the livescore uses the same rule for logos), and the API ID
 * lets API fixtures link to the exact team later. The owner field allows users to register teams
 * later. Public can read; staff add and edit; editors can delete.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'

export const Teams: CollectionConfig = {
  slug: 'teams',
  labels: { singular: 'Team', plural: 'Teams' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'country', 'logo', 'apiTeamId'],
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
        if (data?.name) data.name = String(data.name).trim()
        return data
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      unique: true,
      admin: { description: 'The name as it appears in fixtures, e.g. "Gor Mahia".' },
    },
    { name: 'shortName', type: 'text', maxLength: 6, admin: { description: 'Optional, e.g. GOR' } },
    { name: 'country', type: 'text' },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      label: 'Team logo',
      admin: { description: 'Square image, transparent background works best.' },
    },
    { name: 'apiTeamId', type: 'number', index: true, label: 'API-Football team ID (optional)' },
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar', description: 'Who registered the team, if a user did.' },
    },
  ],
}
