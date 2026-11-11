/**
 * Startups.ts
 * A startup profile: name, one-line pitch, bio, logo, niche, country and city, website and social links,
 * founded year, team size, stage, bootstrapped flag, founders with bios, headline metrics, and whether it
 * is looking for funding (stage, amount, note). Funding rounds are NOT stored here: the profile reads the
 * startup-raises with the same startup name. Status: pending (public submission), live or rejected; staff
 * add profiles as live. The contact email is readable by staff only. The slug comes from the name.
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
    : 'Use a full link starting with https://'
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
      'Startup profiles. Public submissions arrive as Pending: review them, then set Live. Funding rounds come from Startup raises with the same name.',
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
        const name = data.name ?? originalDoc?.name
        if (name && (!originalDoc?.slug || data.name)) {
          let base = slugify(String(name)),
            slug = base
          for (let i = 2; i < 30; i++) {
            const hit = await req.payload.find({
              collection: 'startups',
              where: { slug: { equals: slug } },
              limit: 1,
              depth: 0,
              overrideAccess: true,
            })
            if (!hit.docs.length || String((hit.docs[0] as any).id) === String(originalDoc?.id))
              break
            slug = `${base}-${i}`
          }
          data.slug = slug
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      index: true,
      admin: {
        description: 'Spell it exactly as in Startup raises so the funding history links up.',
      },
    },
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
      name: 'tagline',
      type: 'text',
      required: true,
      maxLength: 160,
      label: 'One-line description',
    },
    { name: 'description', type: 'textarea', maxLength: 1200, label: 'About the startup' },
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
        { name: 'foundedYear', type: 'number', min: 1990, max: new Date().getFullYear() },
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
      name: 'founders',
      type: 'array',
      labels: { singular: 'Founder', plural: 'Founders' },
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'role', type: 'text', admin: { description: 'e.g. CEO and co-founder' } },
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
          'Up to 6, e.g. 3M+ users, KES 40M monthly volume. Only figures the startup has made public.',
      },
      fields: [
        { name: 'value', type: 'text', required: true },
        { name: 'label', type: 'text', required: true },
      ],
    },
    {
      name: 'seeking',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      label: 'Looking for funding',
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
      name: 'contactEmail',
      type: 'email',
      access: { read: ({ req }: any) => isStaff(req.user) },
      admin: { description: 'Private: only staff see it.' },
    },
  ],
}
