/**
 * Referees.ts
 * Referees and other match officials (name, country, gender). Matches pick officials from here, and
 * staff can add one on the spot with "Create new". Used by the referee tracking page, which can be
 * filtered by gender. Public can read; staff add and edit; editors can delete.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { NATIONALITY_OPTIONS } from '../lib/countries'

export const Referees: CollectionConfig = {
  slug: 'referees',
  labels: { singular: 'Referee', plural: 'Referees' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'gender', 'country', 'active'],
    listSearchableFields: ['name'],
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
      name: 'country',
      type: 'select',
      options: NATIONALITY_OPTIONS,
      admin: { description: 'The country the referee is from.' },
    },
    {
      name: 'gender',
      type: 'select',
      index: true,
      options: [
        { label: 'Male', value: 'male' },
        { label: 'Female', value: 'female' },
      ],
      admin: { description: 'Used to filter referees on the public referees page.' },
    },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
}