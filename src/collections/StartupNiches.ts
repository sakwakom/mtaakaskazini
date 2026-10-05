/**
 * StartupNiches.ts
 * The niches for the startup raises tracker (Fintech, Agritech, Sportech...). Each niche
 * with data gets its own chart on /startups. Editors and admins create, reorder and
 * switch niches off; everyone can read them.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

export const StartupNiches: CollectionConfig = {
  slug: 'startup-niches',
  labels: { singular: 'Startup niche', plural: 'Startup niches' },
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'order', 'active'], group: 'Startups' },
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
        if (data && !data.slug && data.title) data.slug = slugify(data.title)
        return data
      },
    ],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      unique: true,
      admin: { description: 'e.g. Fintech, Agritech, Sportech' },
    },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: { description: 'Filled in from the title.' },
    },
    {
      name: 'order',
      type: 'number',
      defaultValue: 0,
      admin: { description: 'Lower numbers show first on the page.' },
    },
    { name: 'active', type: 'checkbox', defaultValue: true, label: 'Show on the page' },
    {
      name: 'description',
      type: 'textarea',
      admin: { description: 'Optional, for your own notes.' },
    },
  ],
}
