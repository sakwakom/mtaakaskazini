import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

export const Offers: CollectionConfig = {
  slug: 'offers',
  admin: { useAsTitle: 'text', defaultColumns: ['text', 'active', 'expiresAt'] },
  access: {
    read: () => true,
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  fields: [
    { name: 'text', type: 'text', required: true, maxLength: 140 },
    { name: 'url', type: 'text' },
    { name: 'active', type: 'checkbox', defaultValue: true },
    { name: 'expiresAt', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
  ],
}
