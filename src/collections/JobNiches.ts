/**
 * JobNiches.ts
 * The niches jobs are filed under (for example Fintech, Football, Sports media, Data and AI),
 * each belonging to a sector (Tech, Sports or Other). Used for the job filters. Editors and
 * admins manage them; everyone can read them.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'

const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

export const JobNiches: CollectionConfig = {
  slug: 'job-niches',
  labels: { singular: 'Job niche', plural: 'Job niches' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'sector', 'order', 'active'],
    group: 'Jobs',
  },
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
    { name: 'title', type: 'text', required: true, unique: true },
    { name: 'slug', type: 'text', unique: true, index: true },
    {
      name: 'sector',
      type: 'select',
      required: true,
      defaultValue: 'tech',
      options: [
        { label: 'Tech', value: 'tech' },
        { label: 'Sports', value: 'sports' },
        { label: 'Other', value: 'other' },
      ],
    },
    { name: 'order', type: 'number', defaultValue: 0 },
    { name: 'active', type: 'checkbox', defaultValue: true },
  ],
}
