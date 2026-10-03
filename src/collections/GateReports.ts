import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'

export const GateReports: CollectionConfig = {
  slug: 'gate-reports',
  labels: { singular: 'Gate report', plural: 'Gate reports' },
  admin: {
    useAsTitle: 'club',
    defaultColumns: ['club', 'level', 'season', 'date', 'opponent', 'amount'],
    group: 'Scores',
    description: 'Reported voluntarily by clubs. Shown publicly on the Gate tracker page.',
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
        if (data?.club) data.club = String(data.club).trim()
        if (data?.opponent) data.opponent = String(data.opponent).trim()
        return data
      },
    ],
  },
  fields: [
    {
      name: 'club',
      type: 'text',
      required: true,
      index: true,
      admin: { description: 'Spell it the same way every time, e.g. "Gor Mahia".' },
    },
    {
      name: 'level',
      type: 'select',
      required: true,
      index: true,
      options: [
        { label: 'KPL', value: 'kpl' },
        { label: 'NSL', value: 'nsl' },
        { label: 'Division 1', value: 'div1' },
        { label: 'Division 2', value: 'div2' },
        { label: 'Regional', value: 'regional' },
      ],
    },
    { name: 'season', type: 'text', required: true, defaultValue: '2026/27', index: true },
    {
      name: 'date',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayOnly' } },
    },
    { name: 'opponent', type: 'text', required: true },
    { name: 'amount', type: 'number', required: true, min: 0, label: 'Gate collection (KES)' },
  ],
}
