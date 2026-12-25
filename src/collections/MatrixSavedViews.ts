import type { CollectionConfig } from 'payload'
import { isAdmin, isStaff } from '../access/roles'

export const MatrixSavedViews: CollectionConfig = {
  slug: 'matrix-saved-views',
  labels: { singular: 'Matrix saved view', plural: 'Matrix saved views' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'entitySlug', 'visibility', 'createdByName', 'updatedAt'],
    group: 'System',
    description: 'Saved filter, search, and sort views for the Data Matrix, synced across devices.',
  },
  access: {
    read: ({ req }) => {
      if (!req.user || !isStaff(req.user)) return false
      if (isAdmin(req.user)) return true
      return {
        or: [
          { visibility: { equals: 'shared' } },
          { createdBy: { equals: req.user.id } },
        ],
      } as any
    },
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => {
      if (!req.user || !isStaff(req.user)) return false
      if (isAdmin(req.user)) return true
      return { createdBy: { equals: req.user.id } }
    },
    delete: ({ req }) => {
      if (!req.user || !isStaff(req.user)) return false
      if (isAdmin(req.user)) return true
      return { createdBy: { equals: req.user.id } }
    },
  },
  hooks: {
    beforeChange: [
      ({ req, operation, data }) => {
        if (operation === 'create' && req.user) {
          return {
            ...data,
            createdBy: req.user.id,
            createdByName: req.user.name || req.user.email || 'Staff',
          }
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 80 },
    { name: 'entitySlug', type: 'text', required: true, index: true },
    { name: 'search', type: 'text', defaultValue: '' },
    { name: 'filters', type: 'json', defaultValue: {} },
    { name: 'sort', type: 'text', defaultValue: '' },
    {
      name: 'visibility',
      type: 'select',
      required: true,
      defaultValue: 'shared',
      options: [
        { label: 'Shared with team', value: 'shared' },
        { label: 'Private (only me)', value: 'private' },
      ],
    },
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      admin: { readOnly: true },
    },
    {
      name: 'createdByName',
      type: 'text',
      admin: { readOnly: true },
    },
  ],
}
