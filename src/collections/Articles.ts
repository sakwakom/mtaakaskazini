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
import { enqueueOutboxEvent } from '../lib/dataEngine/ledger'

const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80)
    .replace(/-$/, '')

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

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
      async ({ data, req, operation, originalDoc }) => {
        // auto-set author on create
        if (operation === 'create' && req.user && !data.author) {
          data.author = req.user.id
        }

        // ── slug: custom slug wins, otherwise the title ──
        const title = String(data.title ?? originalDoc?.title ?? '')
        const customRaw = data.customSlug !== undefined ? data.customSlug : originalDoc?.customSlug
        const custom = slugify(String(customRaw ?? ''))
        const base = custom || slugify(title) || 'article'
        data.customSlug = custom || null // show the cleaned version back to the editor

        const current: string | undefined = originalDoc?.slug
        let slug = base
        if (current && (current === base || new RegExp(`^${escapeRe(base)}-\\d+$`).test(current))) {
          slug = current // unchanged: do not flip between base and base-2
        } else {
          // find a free slug (not used by another article, nor in another article's old links)
          for (let n = 1; n < 100; n++) {
            const candidate = n === 1 ? base : `${base}-${n}`
            const clash = await req.payload.count({
              collection: 'articles',
              where: {
                and: [
                  {
                    or: [
                      { slug: { equals: candidate } },
                      { 'slugHistory.slug': { equals: candidate } },
                    ],
                  },
                  ...(originalDoc?.id ? [{ id: { not_equals: originalDoc.id } }] : []),
                ],
              },
              overrideAccess: true,
            })
            if (clash.totalDocs === 0) {
              slug = candidate
              break
            }
          }
        }
        data.slug = slug

        // ── remember old links (always rebuilt from the saved record, never from the browser) ──
        const history: { slug: string }[] = (originalDoc?.slugHistory ?? []).map(
          (h: { slug: string }) => ({ slug: h.slug }),
        )
        if (current && current !== slug && !history.some((h) => h.slug === current))
          history.push({ slug: current })
        data.slugHistory = history.filter((h) => h.slug !== slug).slice(-20)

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
    afterChange: [
      async ({ doc, previousDoc, req, operation }) => {
        const enteredPending =
          doc?.status === 'pending' &&
          (operation === 'create' || previousDoc?.status !== 'pending')
        if (enteredPending && doc?.submittedByTeam) {
          const teamId =
            typeof doc.submittedByTeam === 'object' ? doc.submittedByTeam.id : doc.submittedByTeam
          const res = await enqueueOutboxEvent(req.payload, {
            eventType: 'ClubStorySubmitted',
            topic: 'editorial.notification',
            aggregateId: doc.id,
            idempotencyKey: `club-story-pending:${String(doc.id)}:${String(doc.updatedAt ?? '')}`,
            data: {
              articleId: doc.id,
              title: String(doc.title ?? ''),
              teamId: teamId ?? null,
              authorId: typeof doc.author === 'object' ? doc.author?.id : (doc.author ?? null),
            },
          })
          if (!res.ok) {
            req.payload.logger.error(
              `Failed to enqueue ClubStorySubmitted outbox event for article ${String(doc.id)}: ${res.error}`,
            )
          }
        }
        return doc
      },
    ],
  },

  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'customSlug',
      type: 'text',
      label: 'Custom link (optional)',
      admin: {
        position: 'sidebar',
        description:
          'Leave empty to build the link from the title (it then follows title edits). Fill it in to keep the link fixed, e.g. gor-mahia-win. Old links always redirect.',
      },
      validate: (v: unknown) => {
        const s = String(v ?? '').trim()
        return !s || /[a-zA-Z0-9]/.test(s) ? true : 'Use letters or numbers.'
      },
    },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'The live link, worked out when you save.',
      },
    },
    {
      name: 'slugHistory',
      type: 'array',
      admin: { hidden: true },
      fields: [{ name: 'slug', type: 'text', index: true }],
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
      name: 'submittedByTeam',
      type: 'relationship',
      relationTo: 'teams',
      label: 'Submitted by club / team (optional)',
      index: true,
      admin: {
        position: 'sidebar',
        description:
          'When a club submits a story for review, editors are notified via the outbox queue.',
      },
    },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'categories',
      required: true,
      admin: { position: 'sidebar', description: 'Main category. Drives the breadcrumb.' },
      filterOptions: { quizOnly: { not_equals: true } },
    },
    {
      name: 'extraCategories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      admin: { position: 'sidebar', description: 'Optional extra categories.' },
      filterOptions: { quizOnly: { not_equals: true } },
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
      name: 'megaMenuFeatured',
      type: 'checkbox',
      defaultValue: false,
      label: 'Feature in mega menu',
      admin: {
        position: 'sidebar',
        description:
          'When checked, this article is promoted to the featured slot on every mega menu. Only one should be checked at a time.',
      },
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
