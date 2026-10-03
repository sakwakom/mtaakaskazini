import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

export const Sports: CollectionConfig = {
  slug: 'sports',
  admin: { useAsTitle: 'name', group: 'Scores' },
  access: {
    read: () => true,
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      admin: { description: 'e.g. football, basketball, rugby' },
    },
  ],
}
