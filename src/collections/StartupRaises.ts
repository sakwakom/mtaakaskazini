/**
 * StartupRaises.ts
 * One record per funding raise: startup, niche, date, amount (USD), round, the investors
 * with the amount each put in, the source (with link) and optional notes. Authors, editors
 * and admins can add raises; editors and admins can delete them. Hidden raises never show
 * publicly. Investor amounts may not add up to more than the total raised.
 */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { ROUNDS } from '../lib/raises'

const httpLink = (v: unknown) =>
  !String(v ?? '').trim() || /^https?:\/\//i.test(String(v).trim())
    ? true
    : 'Use a full link starting with https://'

export const StartupRaises: CollectionConfig = {
  slug: 'startup-raises',
  labels: { singular: 'Startup raise', plural: 'Startup raises' },
  admin: {
    useAsTitle: 'startup',
    defaultColumns: ['startup', 'niche', 'round', 'amount', 'date'],
    group: 'Startups',
    description: 'Amounts are in US dollars. Every raise needs a source. Public page: /startups',
  },
  access: {
    read: ({ req }) => (isStaff(req.user) ? true : { hidden: { not_equals: true } }),
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data?.startup) data.startup = String(data.startup).trim()
        return data
      },
    ],
  },
  fields: [
    {
      name: 'startup',
      type: 'text',
      required: true,
      index: true,
      admin: { description: 'Spell it the same way every time.' },
    },
    {
      name: 'niche',
      type: 'relationship',
      relationTo: 'startup-niches',
      required: true,
      index: true,
    },
    {
      name: 'date',
      type: 'date',
      required: true,
      index: true,
      admin: {
        date: { pickerAppearance: 'dayOnly' },
        description: 'Date the raise was announced.',
      },
    },
    { name: 'amount', type: 'number', required: true, min: 0, label: 'Amount raised (USD)' },
    {
      name: 'round',
      type: 'select',
      required: true,
      defaultValue: 'seed',
      options: ROUNDS.map((r) => ({ label: r.label, value: r.value })),
    },
    {
      name: 'investors',
      type: 'array',
      labels: { singular: 'Investor', plural: 'Investors' },
      admin: {
        description:
          'Who put money in, and how much. Leave the amount empty if it was not disclosed.',
      },
      validate: (value: unknown, { siblingData }: { siblingData: Record<string, unknown> }) => {
        const rows = Array.isArray(value) ? (value as { amount?: number | null }[]) : []
        const sum = rows.reduce((a, r) => a + (Number(r.amount) || 0), 0)
        const total = Number(siblingData?.amount) || 0
        return total === 0 || sum <= total + 1
          ? true
          : `Investor amounts add up to ${sum}, more than the total raise of ${total}.`
      },
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'amount', type: 'number', min: 0, label: 'Amount (USD)' },
        { name: 'lead', type: 'checkbox', defaultValue: false, label: 'Lead investor' },
      ],
    },
    {
      name: 'sourceLabel',
      type: 'text',
      required: true,
      label: 'Source',
      admin: { description: 'e.g. "TechCabal" or "Company announcement"' },
    },
    { name: 'sourceUrl', type: 'text', label: 'Source link', validate: httpLink },
    { name: 'country', type: 'text' },
    { name: 'website', type: 'text', validate: httpLink },
    {
      name: 'notes',
      type: 'textarea',
      admin: {
        description:
          'Short context shown in the details box, e.g. original currency or what the money is for.',
      },
    },
    {
      name: 'hidden',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'Hide from the public page (for unverified entries).',
      },
    },
  ],
}
