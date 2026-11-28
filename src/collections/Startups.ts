/**
 * Startups.ts
 * Startup profile collection with styled tabs:
 * - Profile
 * - Founders & Metrics
 * - Raises (includes seeking toggle/notes + linked raises panel)
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { COUNTRY_OPTIONS } from '../lib/countries'
import { ROUNDS } from '../lib/raises'

export const TEAM_SIZES = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+']

const link = (v: unknown) =>
  !String(v ?? '').trim() || /^https?:\/\//i.test(String(v).trim())
    ? true
    : 'Use a full link starting with http:// or https://'

const squashName = (s: unknown) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]/g, '')

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'startup'

export const Startups: CollectionConfig = {
  slug: 'startups',
  labels: { singular: 'Startup', plural: 'Startups' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'niche', 'country', 'status', 'seeking'],
    group: 'Startups',
    description:
      'Startup profiles. Public submissions arrive as Pending: review them, then set Live. Funding rounds link from Startup raises.',
  },
  access: {
    read: ({ req }) => (isStaff(req.user) ? true : { status: { equals: 'live' } }),
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      async ({ data, originalDoc, req }) => {
        if (!data) return data
        if (data.name) data.name = String(data.name).trim().replace(/\s+/g, ' ')

        const effectiveName = String(data.name ?? originalDoc?.name ?? '').trim()
        if (data.name && squashName(data.name) !== squashName(originalDoc?.name)) {
          const candidates = await req.payload.find({
            collection: 'startups',
            where: { name: { like: data.name.slice(0, 24) } },
            limit: 25,
            depth: 0,
            overrideAccess: true,
          })
          const clash = (candidates.docs as any[]).find(
            (doc) =>
              String(doc.id) !== String(originalDoc?.id) &&
              squashName(doc.name) === squashName(data.name),
          )
          if (clash) {
            throw new Error(
              `Duplicate startup blocked: "${clash.name}" already exists. Open that profile instead of creating another.`,
            )
          }
        }

        const nameChanged =
          Boolean(data.name) &&
          String(data.name).trim().toLowerCase() !==
            String(originalDoc?.name ?? '')
              .trim()
              .toLowerCase()

        if (effectiveName && (!originalDoc?.slug || nameChanged)) {
          const base = slugify(effectiveName)
          let slug = base
          let resolved = false
          for (let i = 2; i < 30; i++) {
            const hit = await req.payload.find({
              collection: 'startups',
              where: { slug: { equals: slug } },
              limit: 1,
              depth: 0,
              overrideAccess: true,
            })
            if (!hit.docs.length || String((hit.docs[0] as any).id) === String(originalDoc?.id)) {
              resolved = true
              break
            }
            slug = `${base.slice(0, 54)}-${i}`
          }
          if (!resolved) {
            slug = `${base.slice(0, 48)}-${Date.now().toString(36)}`
          }
          data.slug = slug
        }

        if (data.seeking === false) {
          data.seekingStage = null
          data.seekingAmount = null
          data.seekingNote = null
        }

        return data
      },
    ],
  },
  fields: [
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'live',
      index: true,
      options: [
        { label: 'Pending review', value: 'pending' },
        { label: 'Live', value: 'live' },
        { label: 'Rejected', value: 'rejected' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Profile',
          fields: [
            {
              name: 'name',
              type: 'text',
              required: true,
              index: true,
            },
            {
              name: 'tagline',
              type: 'text',
              required: true,
              maxLength: 160,
              label: 'One-line description',
            },
            {
              name: 'description',
              type: 'textarea',
              maxLength: 1200,
              label: 'About the startup',
            },
            { name: 'logo', type: 'upload', relationTo: 'media' },
            {
              name: 'niche',
              type: 'relationship',
              relationTo: 'startup-niches',
              required: true,
              index: true,
            },
            {
              type: 'row',
              fields: [
                { name: 'country', type: 'select', options: COUNTRY_OPTIONS, index: true },
                { name: 'city', type: 'text' },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'website', type: 'text', validate: link as any },
                { name: 'linkedin', type: 'text', label: 'LinkedIn', validate: link as any },
                { name: 'xHandle', type: 'text', label: 'X link', validate: link as any },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'foundedYear',
                  type: 'number',
                  min: 1990,
                  validate: (v: unknown) => {
                    if (v === null || v === undefined || v === '') return true
                    const year = Number(v)
                    const currentYear = new Date().getFullYear()
                    if (!Number.isInteger(year) || year < 1990 || year > currentYear) {
                      return `Founded year must be between 1990 and ${currentYear}.`
                    }
                    return true
                  },
                },
                {
                  name: 'teamSize',
                  type: 'select',
                  options: TEAM_SIZES.map((v) => ({ label: v, value: v })),
                },
                {
                  name: 'stage',
                  type: 'select',
                  label: 'Current stage',
                  options: ROUNDS.map((r) => ({ label: r.label, value: r.value })),
                },
              ],
            },
            {
              name: 'bootstrapped',
              type: 'checkbox',
              defaultValue: false,
              label: 'Bootstrapped (no outside funding)',
            },
            {
              name: 'contactEmail',
              type: 'email',
              access: { read: ({ req }: any) => isStaff(req.user) },
              admin: { description: 'Private: only staff see it.' },
            },
          ],
        },
        {
          label: 'Founders & Metrics',
          fields: [
            {
              name: 'founders',
              type: 'array',
              labels: { singular: 'Founder', plural: 'Founders' },
              fields: [
                { name: 'name', type: 'text', required: true },
                {
                  name: 'role',
                  type: 'text',
                  admin: { description: 'e.g. CEO and co-founder' },
                },
                { name: 'bio', type: 'textarea', maxLength: 600 },
                { name: 'linkedin', type: 'text', validate: link as any },
              ],
            },
            {
              name: 'metrics',
              type: 'array',
              maxRows: 6,
              label: 'Headline metrics',
              admin: {
                description:
                  'Up to 6, e.g. 85,000+ systems sold, up to 300% yield increase. Only public figures.',
              },
              fields: [
                { name: 'value', type: 'text', required: true },
                { name: 'label', type: 'text', required: true },
              ],
            },
          ],
        },
        {
          label: 'Raises',
          fields: [
            {
              name: 'seeking',
              type: 'checkbox',
              defaultValue: false,
              index: true,
              label:
                'Actively Raising (shows "Actively Raising" badge on public pages when ticked)',
            },
            {
              name: 'seekingStage',
              type: 'select',
              options: ROUNDS.map((r) => ({ label: r.label, value: r.value })),
              admin: { condition: (d: any) => d?.seeking },
            },
            {
              name: 'seekingAmount',
              type: 'number',
              min: 0,
              label: 'Amount sought (USD)',
              admin: { condition: (d: any) => d?.seeking },
            },
            {
              name: 'seekingNote',
              type: 'textarea',
              maxLength: 400,
              label: 'What the money is for',
              admin: { condition: (d: any) => d?.seeking },
            },
            {
              name: 'startupRaisesPanel',
              type: 'ui',
              admin: {
                components: {
                  Field: './components/admin/StartupRaisesTab#StartupRaisesTab',
                },
              },
            },
          ],
        },
      ],
    },
  ],
}
