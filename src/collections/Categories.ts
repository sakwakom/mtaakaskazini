import type { CollectionConfig } from 'payload'

export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: { useAsTitle: 'title' },
  access: {
    read: () => true,
    create: ({ req }) => ['editor', 'admin'].includes(req.user?.role as string),
    update: ({ req }) => ['editor', 'admin'].includes(req.user?.role as string),
    delete: ({ req }) => ['editor', 'admin'].includes(req.user?.role as string),
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      admin: { description: 'URL-friendly, e.g. "football"' },
    },
    {
      name: 'parent',
      type: 'relationship',
      relationTo: 'categories',
      admin: { description: 'Optional. Makes this a sub-category (Sports > Football).' },
    },
    { name: 'showInMenu', type: 'checkbox', defaultValue: true },
    { name: 'menuOrder', type: 'number', defaultValue: 0 },

    {
      name: 'showLivescore',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'Show the livescore sidebar on this category page and its articles (use for Sports).',
      },
    },
    {
      name: 'kind',
      type: 'select',
      defaultValue: 'topic',
      options: [
        { label: 'Topic', value: 'topic' },
        { label: 'Brand or organisation', value: 'brand' },
      ],
    },
    {
      name: 'quizOnly',
      type: 'checkbox',
      defaultValue: false,
      label: 'Quiz category only (hide from the article category list)',
    },
    {
      name: 'alsoRelevantTo',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      label: 'Also relevant to',
      admin: {
        description: 'Quiz questions here also count for these categories, e.g. Sauti Sol: Kenya.',
      },
    },
  ],
}
