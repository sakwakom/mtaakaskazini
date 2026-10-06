/**
 * Jobs.ts
 * Job listings for the tech and sports ecosystems. Each job has the hiring company (name,
 * logo, website), a niche, a work mode (Remote, Hybrid, On-site) with the location or the
 * remote region, a level, an employment type, optional pay (placed automatically in a monthly
 * pay band for filtering), a short overview, 4 to 5 responsibilities and requirements, an
 * apply link or email, and a closing date. Public visitors see only live jobs. Editors and
 * admins manage everything; people submit jobs from /jobs/post and an editor approves them.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access/roles'
import {
  CURRENCIES,
  EMPLOYMENT,
  LEVELS,
  PAY_BANDS,
  PERIODS,
  WORK_MODES,
  bandFor,
  newSlug,
  safeHttp,
} from '../lib/jobs'

type S = { siblingData: Record<string, unknown> }
const httpLink = (v: unknown) =>
  !String(v ?? '').trim() || safeHttp(v) ? true : 'Use a full link starting with https://'
const editorOnly = {
  create: ({ req }: any) => isEditorOrAdmin(req.user),
  update: ({ req }: any) => isEditorOrAdmin(req.user),
}

export const Jobs: CollectionConfig = {
  slug: 'jobs',
  labels: { singular: 'Job', plural: 'Jobs' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'companyName', 'niche', 'workMode', 'status', 'closesAt'],
    group: 'Jobs',
  },
  access: {
    read: ({ req }) => (isEditorOrAdmin(req.user) ? true : { status: { equals: 'live' } }),
    create: ({ req }) => isEditorOrAdmin(req.user),
    update: ({ req }) => isEditorOrAdmin(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && data.title) data.slug = newSlug(String(data.title))
        return data
      },
    ],
    beforeChange: [
      ({ data, originalDoc }) => {
        const m = { ...(originalDoc ?? {}), ...data }
        data.payBand = bandFor(m, m.employment)
        if (m.status === 'live' && !m.postedAt) data.postedAt = new Date().toISOString()
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true, maxLength: 120 },
    { name: 'slug', type: 'text', unique: true, index: true, admin: { position: 'sidebar' } },
    { name: 'companyName', type: 'text', required: true, label: 'Company hiring', index: true },
    { name: 'companyLogo', type: 'upload', relationTo: 'media', label: 'Company logo' },
    { name: 'companyUrl', type: 'text', label: 'Company website', validate: httpLink },
    { name: 'niche', type: 'relationship', relationTo: 'job-niches', required: true, index: true },
    {
      name: 'workMode',
      type: 'select',
      required: true,
      defaultValue: 'onsite',
      index: true,
      options: WORK_MODES.map((o) => ({ ...o })),
    },
    {
      name: 'city',
      type: 'text',
      admin: { condition: (d) => d?.workMode !== 'remote' },
      validate: (v: unknown, { siblingData }: S) =>
        siblingData?.workMode === 'remote' || String(v ?? '').trim()
          ? true
          : 'City is required for on-site and hybrid jobs.',
    },
    {
      name: 'country',
      type: 'text',
      admin: { condition: (d) => d?.workMode !== 'remote' },
      validate: (v: unknown, { siblingData }: S) =>
        siblingData?.workMode === 'remote' || String(v ?? '').trim()
          ? true
          : 'Country is required for on-site and hybrid jobs.',
    },
    {
      name: 'remoteRegion',
      type: 'text',
      label: 'Remote: where can applicants live?',
      admin: {
        condition: (d) => d?.workMode === 'remote',
        description: 'e.g. "Global", "Kenya only", "East Africa", "UK only"',
      },
      validate: (v: unknown, { siblingData }: S) =>
        siblingData?.workMode !== 'remote' || String(v ?? '').trim()
          ? true
          : 'Say where remote applicants may live, e.g. Global or Kenya only.',
    },
    {
      name: 'timezoneNote',
      type: 'text',
      label: 'Time zone (optional)',
      admin: {
        condition: (d) => d?.workMode === 'remote',
        description: 'e.g. "Must overlap with EAT (UTC+3)"',
      },
    },
    {
      name: 'level',
      type: 'select',
      required: true,
      defaultValue: 'mid',
      index: true,
      options: LEVELS.map((o) => ({ ...o })),
    },
    {
      name: 'employment',
      type: 'select',
      required: true,
      defaultValue: 'full-time',
      options: EMPLOYMENT.map((o) => ({ ...o })),
    },

    { name: 'payMin', type: 'number', min: 0, label: 'Pay from (optional)' },
    { name: 'payMax', type: 'number', min: 0, label: 'Pay up to (optional)' },
    {
      name: 'payCurrency',
      type: 'select',
      defaultValue: 'KES',
      options: CURRENCIES.map((o) => ({ ...o })),
    },
    {
      name: 'payPeriod',
      type: 'select',
      defaultValue: 'month',
      options: PERIODS.map((o) => ({ ...o })),
    },
    {
      name: 'payBand',
      type: 'select',
      index: true,
      options: PAY_BANDS.map((o) => ({ ...o })),
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Worked out automatically for the pay filter.',
      },
    },

    {
      name: 'overview',
      type: 'textarea',
      required: true,
      maxLength: 500,
      admin: { description: 'Two or three sentences about the role.' },
    },
    {
      name: 'responsibilities',
      type: 'array',
      maxRows: 8,
      labels: { singular: 'Responsibility', plural: 'Key responsibilities' },
      admin: { description: 'Aim for 4 or 5 short bullets.' },
      fields: [{ name: 'text', type: 'text', required: true, maxLength: 200 }],
    },
    {
      name: 'requirements',
      type: 'array',
      maxRows: 8,
      labels: { singular: 'Requirement', plural: 'Requirements' },
      admin: { description: 'Aim for 4 or 5 short bullets.' },
      fields: [{ name: 'text', type: 'text', required: true, maxLength: 200 }],
    },

    {
      name: 'applyUrl',
      type: 'text',
      label: 'Apply link (https)',
      validate: (v: unknown, { siblingData }: S) => {
        const s = String(v ?? '').trim()
        if (!s && !siblingData?.applyEmail) return 'Add an apply link or an apply email.'
        return !s || safeHttp(s) ? true : 'Use a full link starting with https://'
      },
    },
    { name: 'applyEmail', type: 'email', label: 'Or apply by email' },

    {
      name: 'closesAt',
      type: 'date',
      label: 'Closing date (optional)',
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
        description: 'The job disappears from the board after this.',
      },
    },
    {
      name: 'postedAt',
      type: 'date',
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Filled in when it goes live.',
      },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      index: true,
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Pending review', value: 'pending' },
        { label: 'Live', value: 'live' },
        { label: 'Closed', value: 'closed' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'featured',
      type: 'checkbox',
      defaultValue: false,
      label: 'Featured (shown first)',
      access: editorOnly,
      admin: { position: 'sidebar' },
    },
    { name: 'owner', type: 'relationship', relationTo: 'users', admin: { position: 'sidebar' } },
  ],
}
