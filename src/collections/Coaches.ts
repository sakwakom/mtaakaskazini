/**
 * Coaches.ts
 * The people who coach: name, gender and nationality. A coach is entered once and can have many
 * stints (spells at a team) in the Coach stints collection, so their whole career is tracked
 * even when they move between teams. The name must be unique: spell it the same way every time,
 * and add a place or middle name if two different coaches share a name. Public can read; staff
 * add and edit; editors can delete.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'

export const Coaches: CollectionConfig = {
  slug: 'coaches',
  labels: { singular: 'Coach', plural: 'Coaches' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'gender', 'nationality'],
    listSearchableFields: ['name', 'nationality'],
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
        if (data?.name) data.name = String(data.name).trim().replace(/\s+/g, ' ')
        if (typeof data?.nationality === 'string')
          data.nationality = data.nationality.trim().replace(/\s+/g, ' ')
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
    {
      name: 'gender',
      type: 'select',
      index: true,
      options: [
        { label: 'Male', value: 'male' },
        { label: 'Female', value: 'female' },
      ],
    },
    { name: 'nationality', type: 'text', index: true, admin: { description: 'e.g. Kenyan' } },
  ],
}
