/**
 * PastCategories.ts
 * Categories for the "From Our Past" page (for example Politics, Economy, Population, Sports
 * history). A chart appears on that page when an editor picks one of these on the Visual.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'
import { slugify } from '../lib/quizCore'

export const PastCategories: CollectionConfig = {
  slug: 'past-categories',
  labels: { singular: 'Past data category', plural: 'Past data categories' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'order', 'active'], group: 'Data' },
  access: {
    read: () => true,
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data?.title) data.title = String(data.title).trim()
        if (data && !data.slug && data.title) data.slug = slugify(String(data.title))
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true, unique: true },
    { name: 'slug', type: 'text', unique: true, index: true },
    {
      name: 'order',
      type: 'number',
      defaultValue: 0,
      admin: { description: 'Lower numbers show first.' },
    },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
}
