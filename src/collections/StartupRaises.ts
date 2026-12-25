/**
 * StartupRaises.ts
 * One record per funding raise: linked startup profile + name, niche, announced date,
 * hidden/undisclosed amount flag, USD amount (commas supported), instrument (Equity/Debt/Grant),
 * round, deal structure, FX-protected flag, investors/parties, source, use of funds, and notes.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { revalidatePath, revalidateTag } from 'next/cache'
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { ROUNDS, parseAmount } from '../lib/raises'

const httpLink = (v: unknown) =>
  !String(v ?? '').trim() || /^https?:\/\//i.test(String(v).trim())
    ? true
    : 'Use a full link starting with http:// or https://'

const squashName = (s: unknown) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]/g, '')

const parseCommaNumber = (v: unknown): unknown => {
  if (typeof v === 'string') {
    const cleaned = v.replace(/,/g, '').trim()
    if (!cleaned) return 0
    const parsed = parseAmount(cleaned)
    return Number.isNaN(parsed) ? Number(cleaned) : parsed
  }
  return v
}

export const StartupRaises: CollectionConfig = {
  slug: 'startup-raises',
  labels: { singular: 'Startup raise', plural: 'Startup raises' },
  admin: {
    useAsTitle: 'startup',
    defaultColumns: ['startup', 'niche', 'instrument', 'round', 'amount', 'hideAmount', 'date'],
    group: 'Startups',
    description:
      'Amounts are in US dollars (commas supported). Every raise needs a source. Public page: /startups',
  },
  access: {
    read: ({ req }) => (isStaff(req.user) ? true : { hidden: { not_equals: true } }),
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      async ({ data, originalDoc, operation, req }) => {
        if (!data) return data
        if (data.startup) data.startup = String(data.startup).trim().replace(/\s+/g, ' ')
        if (data.amount !== undefined) data.amount = parseCommaNumber(data.amount)
        if (data.hideAmount) data.amount = 0
        if (Array.isArray(data.investors)) {
          data.investors = data.investors.map((inv: any) => ({
            ...inv,
            amount:
              inv?.amount !== undefined && inv?.amount !== null
                ? parseCommaNumber(inv.amount)
                : inv?.amount,
          }))
        }

        const effectiveStartup = String(data.startup ?? originalDoc?.startup ?? '').trim()
        const effectiveDate = String(data.date ?? originalDoc?.date ?? '').slice(0, 10)
        const effectiveRound = String(data.round ?? originalDoc?.round ?? '')
        const effectiveAmount = Number(data.amount ?? originalDoc?.amount ?? 0)
        const effectiveHiddenAmt = Boolean(data.hideAmount ?? originalDoc?.hideAmount)

        if (!data.startupProfile && effectiveStartup) {
          const match = await req.payload.find({
            collection: 'startups',
            where: { name: { like: effectiveStartup.slice(0, 24) } },
            limit: 20,
            depth: 0,
            overrideAccess: true,
          })
          const exact = (match.docs as any[]).find(
            (doc) => squashName(doc.name) === squashName(effectiveStartup),
          )
          if (exact) data.startupProfile = exact.id
        }

        if (
          !data.allowDuplicate &&
          effectiveStartup &&
          effectiveDate &&
          (operation === 'create' ||
            data.startup !== undefined ||
            data.date !== undefined ||
            data.round !== undefined ||
            data.amount !== undefined ||
            data.hideAmount !== undefined)
        ) {
          const existing = await req.payload.find({
            collection: 'startup-raises',
            where: { startup: { like: effectiveStartup.slice(0, 24) } },
            limit: 50,
            depth: 0,
            overrideAccess: true,
          })
          const dup = (existing.docs as any[]).find((doc) => {
            if (originalDoc && String(doc.id) === String(originalDoc.id)) return false
            const sameStartup = squashName(doc.startup) === squashName(effectiveStartup)
            const sameDate = String(doc.date ?? '').slice(0, 10) === effectiveDate
            const sameRound = String(doc.round ?? '') === effectiveRound
            const sameAmt =
              Boolean(doc.hideAmount) === effectiveHiddenAmt &&
              (effectiveHiddenAmt || Number(doc.amount) === effectiveAmount)
            return sameStartup && sameDate && sameRound && sameAmt
          })
          if (dup) {
            throw new Error(
              `Duplicate raise blocked: "${effectiveStartup}" already has a ${effectiveRound} entry on ${effectiveDate}. Enable "Allow duplicate tranche" if this is a separate deal.`,
            )
          }
        }

        return data
      },
    ],
    afterChange: [
      ({ doc }) => {
        try {
          revalidatePath('/startups')
          revalidateTag('startup-raises')
        } catch {
          // Safe outside Next.js request context (e.g. CLI scripts/seeds)
        }
        return doc
      },
    ],
  },
  fields: [
    {
      name: 'startupProfile',
      type: 'relationship',
      relationTo: 'startups',
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Canonical startup profile link.',
      },
    },
    {
      name: 'startup',
      type: 'text',
      required: true,
      index: true,
      admin: {
        components: {
          Field: './components/admin/StartupLookupField#StartupLookupField',
        },
      },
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
        description: 'Announced date of the raise.',
      },
    },
    {
      name: 'hideAmount',
      type: 'checkbox',
      defaultValue: false,
      label: 'Hide amount (undisclosed figure)',
      admin: {
        description:
          'When checked, shows an Undisclosed indicator instead of a dollar figure and excludes the amount from charts/totals.',
      },
    },
    {
      name: 'amount',
      type: 'number',
      required: true,
      min: 0,
      defaultValue: 0,
      label: 'Amount raised (USD)',
      admin: {
        description: 'Enter digits or commas (e.g. 1,000,000). Use 0 when amount is undisclosed.',
      },
    },
    {
      name: 'instrument',
      type: 'select',
      required: true,
      defaultValue: 'equity',
      index: true,
      label: 'Capital instrument',
      options: [
        { label: 'Equity', value: 'equity' },
        { label: 'Debt', value: 'debt' },
        { label: 'Grant', value: 'grant' },
      ],
    },
    {
      name: 'round',
      type: 'select',
      required: true,
      defaultValue: 'seed',
      options: ROUNDS.map((r) => ({ label: r.label, value: r.value })),
    },
    {
      name: 'dealStructure',
      type: 'text',
      label: 'Deal structure / vehicle',
      admin: {
        description:
          'e.g. SPV securitisation, senior secured facility, pay-as-you-grow receivables, convertible.',
      },
    },
    {
      name: 'fxProtected',
      type: 'checkbox',
      defaultValue: false,
      label: 'FX-protected / hedged capital',
    },
    {
      name: 'investors',
      type: 'array',
      labels: { singular: 'Investor / Party', plural: 'Investors & Parties' },
      admin: {
        description:
          'Investors, lenders, arrangers or SPV partners. Leave amount empty if undisclosed.',
      },
      validate: (value: unknown, { siblingData }: { siblingData: Record<string, unknown> }) => {
        if (siblingData?.hideAmount) return true
        const rows = Array.isArray(value) ? (value as { amount?: number | null }[]) : []
        const sum = rows.reduce((a, r) => a + (Number(r.amount) || 0), 0)
        const total = Number(siblingData?.amount) || 0
        return total === 0 || sum <= total + 1
          ? true
          : `Investor amounts add up to ${sum}, more than the total raise of ${total}.`
      },
      fields: [
        { name: 'name', type: 'text', required: true },
        {
          name: 'role',
          type: 'select',
          defaultValue: 'investor',
          options: [
            { label: 'Investor', value: 'investor' },
            { label: 'Debt lender / Funder', value: 'lender' },
            { label: 'Structurer / Platform', value: 'structurer' },
            { label: 'SPV / Vehicle', value: 'spv' },
            { label: 'Grant maker', value: 'grantmaker' },
          ],
        },
        { name: 'amount', type: 'number', min: 0, label: 'Amount (USD)' },
        { name: 'lead', type: 'checkbox', defaultValue: false, label: 'Lead / Anchor' },
      ],
    },
    {
      name: 'sourceLabel',
      type: 'text',
      required: true,
      label: 'Source',
      admin: { description: 'e.g. "African-Startups", "TechCabal" or "Company release"' },
    },
    { name: 'sourceUrl', type: 'text', label: 'Source link', validate: httpLink },
    {
      name: 'country',
      type: 'text',
      admin: { description: 'Primary HQ or operating country (e.g. Kenya).' },
    },
    { name: 'website', type: 'text', validate: httpLink },
    {
      name: 'useOfFunds',
      type: 'textarea',
      label: 'Use of funds & traction notes',
      admin: {
        description:
          'What the capital funds (e.g. receivables, working capital) plus stated traction or impact claims.',
      },
    },
    {
      name: 'notes',
      type: 'textarea',
      admin: {
        description: 'Short context shown in the popup (e.g. SPV/subsidiary details, currency).',
      },
    },
    {
      name: 'allowDuplicate',
      type: 'checkbox',
      defaultValue: false,
      label: 'Allow duplicate tranche on same day',
      admin: {
        position: 'sidebar',
        description:
          'Check only if a startup closed two distinct deals with identical date and amount.',
      },
    },
    {
      name: 'hidden',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'Hide the entire raise record from public pages.',
      },
    },
  ],
}
