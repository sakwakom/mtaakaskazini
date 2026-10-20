/**
 * Referees.ts
 * Referees and other match officials (name, county). Matches pick officials from here, and staff can
 * add one on the spot with "Create new". Used by the referee tracking page. Public can read; staff
 * add and edit; editors can delete.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'

export const Referees: CollectionConfig = {
  slug: 'referees',
  labels: { singular: 'Referee', plural: 'Referees' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'county', 'active'], group: 'Scores' },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data?.name) data.name = String(data.name).trim().replace(/\s+/g, ' ')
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
      admin: { description: 'Spell the name the same way every time.' },
    },
    { name: 'county', type: 'text' },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
}
