import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'

export const LiveEntries: CollectionConfig = {
  slug: 'live-entries',
  labels: { singular: 'Live update', plural: 'Live updates' },
  admin: { useAsTitle: 'body', defaultColumns: ['body', 'article', 'kind', 'pinned', 'createdAt'] },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  fields: [
    {
      name: 'article',
      type: 'relationship',
      relationTo: 'articles',
      required: true,
      index: true,
      filterOptions: { isLive: { equals: true } },
      admin: { description: 'Only articles with "Live blog" ticked appear here.' },
    },
    {
      name: 'kind',
      type: 'select',
      defaultValue: 'update',
      options: [
        { label: 'Update', value: 'update' },
        { label: 'Goal / key moment', value: 'key' },
        { label: 'Breaking', value: 'breaking' },
        { label: 'Result / final', value: 'result' },
      ],
    },
    { name: 'body', type: 'textarea', required: true, maxLength: 1000 },
    { name: 'image', type: 'upload', relationTo: 'media' },
    {
      name: 'youtubeUrl',
      type: 'text',
      label: 'YouTube link (optional)',
      validate: (v: unknown) =>
        !v || /^https?:\/\/(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/)[\w-]{11}/.test(String(v))
          ? true
          : 'Enter a valid YouTube link.',
    },
    {
      name: 'pinned',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Pinned updates stay at the top.' },
    },
  ],
}
