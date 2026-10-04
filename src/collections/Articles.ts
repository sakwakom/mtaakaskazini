/**
 * Articles.ts
 * The main content collection: news, features, Our People, data stories, press releases
 * and sponsored stories. Handles the editorial workflow (draft, pending, published,
 * scheduled), editor-only flags (Editor's pick, Premium, Data story of the week), live
 * blogs, sources, corrections, TAGS, attached data visuals, and a rich text body that
 * supports blocks (media embed, data visual, table, pull quote).
 */
import type { CollectionConfig, Where } from 'payload'
import { BlocksFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { articleBlocks } from '../blocks/articleBlocks'

const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

export const Articles: CollectionConfig = {
  slug: 'articles',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'type', 'status', 'author', 'publishedAt'],
  },
  access: {
    // Public sees only published articles whose date has passed.
    // Authors also see their own. Editors/admins see everything.
    read: ({ req: { user } }) => {
      if (isEditorOrAdmin(user)) return true
      const published: Where = {
        and: [
          { status: { equals: 'published' } },
          { publishedAt: { less_than_equal: new Date().toISOString() } },
        ],
      }
      if (user?.role === 'author') {
        return { or: [published, { author: { equals: user.id } }] }
      }
      return published
    },
    create: ({ req: { user } }) => isStaff(user),
    update: ({ req: { user } }) => {
      if (isEditorOrAdmin(user)) return true
      if (user?.role === 'author') return { author: { equals: user.id } }
      return false
    },
    delete: ({ req: { user } }) => isEditorOrAdmin(user),
  },
  hooks: {
    beforeChange: [
      ({ data, req, operation }) => {
        // auto-set author on create
        if (operation === 'create' && req.user && !data.author) {
          data.author = req.user.id
        }
        // auto-slug from title
        if (!data.slug && data.title) data.slug = slugify(data.title)
        // authors cannot publish: downgrade to pending
        if (!isEditorOrAdmin(req.user) && data.status === 'published') {
          data.status = 'pending'
        }
        // stamp publish date the first time it's published
        if (data.status === 'published' && !data.publishedAt) {
          data.publishedAt = new Date().toISOString()
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: { position: 'sidebar', description: 'Auto-filled from the title if left empty.' },
    },
    {
      name: 'subtitle',
      type: 'text',
      admin: { description: 'The standfirst under the headline.' },
    },
    {
      name: 'type',
      type: 'select',
      required: true,
      defaultValue: 'news',
      options: [
        { label: 'News (short)', value: 'news' },
        { label: 'Feature (long form)', value: 'feature' },
        { label: 'Our People', value: 'our-people' },
        { label: 'Data Story', value: 'data-story' },
        { label: 'Press Release', value: 'press-release' },
        { label: 'Sponsored', value: 'sponsored' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Pending editor approval', value: 'pending' },
        { label: 'Published', value: 'published' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'publishedAt',
      type: 'date',
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Set a future date to schedule publishing.',
      },
    },
    {
      name: 'author',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'categories',
      required: true,
      admin: { position: 'sidebar', description: 'Main category. Drives the breadcrumb.' },
    },
    {
      name: 'extraCategories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      admin: { position: 'sidebar', description: 'Optional extra categories.' },
    },
    {
      name: 'tags',
      type: 'relationship',
      relationTo: 'tags',
      hasMany: true,
      admin: {
        position: 'sidebar',
        description:
          'Shown at the bottom of the story. Stories with the same tags are suggested underneath. Type a new tag to create it.',
      },
    },
    { name: 'heroImage', type: 'upload', relationTo: 'media' },
    { name: 'imageCredit', type: 'text' },
    {
      name: 'excerpt',
      type: 'textarea',
      maxLength: 300,
      admin: {
        description: 'Short summary for the homepage grid, data story block and social shares.',
      },
    },
    {
      name: 'content',
      type: 'richText',
      required: true,
      editor: lexicalEditor({
        features: ({ defaultFeatures }) => [
          ...defaultFeatures,
          BlocksFeature({ blocks: articleBlocks }),
        ],
      }),
      admin: {
        description: 'Type "/" to insert a media embed, a data visual, a table or a pull quote.',
      },
    },

    // Data visuals: charts, maps, timelines and embeds built under Data > Visuals
    {
      name: 'visuals',
      type: 'relationship',
      relationTo: 'visuals',
      hasMany: true,
      label: 'Data visuals (charts, maps, timelines, embeds)',
      admin: {
        description:
          'Shown with the article. On data stories they appear above the text. The first one is used on the homepage and in the newsletter. To place a visual inside the text instead, use the "Data visual" block.',
      },
    },

    // Editor-only flags
    {
      name: 'isEditorsPick',
      type: 'checkbox',
      defaultValue: false,
      label: "Editor's pick (shows in Top Picks)",
      admin: { position: 'sidebar' },
      access: {
        create: ({ req }) => isEditorOrAdmin(req.user),
        update: ({ req }) => isEditorOrAdmin(req.user),
      },
    },
    {
      name: 'isDataStoryOfWeek',
      type: 'checkbox',
      defaultValue: false,
      label: 'Data story of the week (homepage)',
      admin: { position: 'sidebar', condition: (data) => data?.type === 'data-story' },
      access: {
        create: ({ req }) => isEditorOrAdmin(req.user),
        update: ({ req }) => isEditorOrAdmin(req.user),
      },
    },
    {
      name: 'isPremium',
      type: 'checkbox',
      defaultValue: false,
      label: 'Premium (paywalled)',
      admin: { position: 'sidebar' },
      access: {
        create: ({ req }) => isEditorOrAdmin(req.user),
        update: ({ req }) => isEditorOrAdmin(req.user),
      },
    },
    {
      name: 'isLive',
      type: 'checkbox',
      defaultValue: false,
      label: 'Live blog (shows the live updates feed)',
      admin: { position: 'sidebar' },
    },
    {
      name: 'views',
      type: 'number',
      defaultValue: 0,
      admin: { position: 'sidebar', readOnly: true },
    },

    // Sponsored content details
    {
      name: 'sponsor',
      type: 'group',
      admin: { condition: (data) => data?.type === 'sponsored' },
      fields: [
        { name: 'name', type: 'text' },
        { name: 'logo', type: 'upload', relationTo: 'media' },
        { name: 'url', type: 'text' },
      ],
    },

    // Credibility and transparency
    {
      name: 'sources',
      type: 'array',
      labels: { singular: 'Source', plural: 'Sources' },
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'url', type: 'text' },
      ],
    },
    {
      name: 'corrections',
      type: 'array',
      labels: { singular: 'Correction', plural: 'Corrections' },
      admin: { description: 'Shown publicly at the end of the article.' },
      fields: [
        { name: 'date', type: 'date', required: true },
        { name: 'note', type: 'textarea', required: true },
      ],
    },
  ],
}
