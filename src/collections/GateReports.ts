/**
 * GateReports.ts
 * Gate collections reported by clubs. PUBLIC (shown on /gate-tracker): club, competition, season,
 * date, opponent, collection. The ticket detail (stadium, tiers, attendance, sales channel,
 * platform) is the shared gateDetailFields set, staff-only where it is sensitive. Reports are
 * entered here, or created automatically from a FINISHED match that has a collection; those carry a
 * "match" link and are edited on the match. The collection is typed with commas ("1,250,000").
 * "level" is the old classification: kept hidden so earlier reports stay valid.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { gateDetailFields } from '../lib/gateFields'
import { formatMoney, parseMoney } from '../lib/money'

const staffOnly = { read: ({ req }: any) => isStaff(req.user) }
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

export const GateReports: CollectionConfig = {
  slug: 'gate-reports',
  labels: { singular: 'Gate report', plural: 'Gate reports' },
  admin: {
    useAsTitle: 'club',
    defaultColumns: ['club', 'competition', 'season', 'date', 'opponent', 'amountInput'],
    group: 'Scores',
    description:
      'Reported voluntarily by clubs. Reports with a match link come from that match: edit them there.',
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => (isStaff(req.user) ? { match: { exists: false } } : false),
    delete: ({ req }) => isEditorOrAdmin(req.user),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (!data) return data
        if (data.club) data.club = String(data.club).trim()
        if (data.opponent) data.opponent = String(data.opponent).trim()
        const typed = String(data.amountInput ?? '').trim()
        const n = typed ? parseMoney(typed) : (data.amount ?? null)
        if (n != null) {
          data.amount = n
          data.amountInput = formatMoney(n)
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'club',
      type: 'text',
      required: true,
      index: true,
      admin: { description: 'Spell it the same way every time, e.g. "Gor Mahia".' },
    },
    {
      name: 'competition',
      type: 'relationship',
      relationTo: 'competitions',
      index: true,
      admin: { description: 'The same list as Matches.' },
      validate: (v: unknown, { siblingData }: { siblingData: Record<string, any> }) =>
        v || siblingData?.level ? true : 'Pick the competition.',
    },
    {
      name: 'level',
      type: 'select',
      index: true,
      admin: { hidden: true },
      options: [
        { label: 'KPL', value: 'kpl' },
        { label: 'NSL', value: 'nsl' },
        { label: 'Division 1', value: 'div1' },
        { label: 'Division 2', value: 'div2' },
        { label: 'Regional', value: 'regional' },
      ],
    },
    { name: 'season', type: 'text', required: true, defaultValue: '2026/27', index: true },
    {
      name: 'date',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayOnly' } },
    },
    { name: 'opponent', type: 'text', required: true },
    {
      name: 'amountInput',
      type: 'text',
      label: 'Gate collection (KES)',
      admin: {
        description: 'Type it with or without commas, e.g. 1,250,000. It is saved with commas.',
      },
      validate: (v: unknown, { siblingData }: { siblingData: Record<string, any> }) => {
        const typed = String(v ?? '').trim()
        if (!typed) return siblingData?.amount != null ? true : 'Enter the gate collection.'
        return parseMoney(typed) != null
          ? true
          : 'Use digits only, with or without commas, e.g. 1,250,000.'
      },
    },
    {
      name: 'amount',
      type: 'number',
      required: true,
      min: 0,
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Worked out from the entry above.',
      },
    },
    {
      name: 'match',
      type: 'relationship',
      relationTo: 'matches',
      index: true,
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Set when this report comes from a match. Edit it on the match.',
      },
    },

    {
      name: 'homeAway',
      type: 'select',
      label: 'Reporting club played',
      access: staffOnly,
      options: [
        { label: 'At home', value: 'home' },
        { label: 'Away', value: 'away' },
      ],
    },
    {
      name: 'kickoffTime',
      type: 'text',
      label: 'Kickoff time (HH:mm, Nairobi time)',
      access: staffOnly,
      validate: (v: unknown) =>
        !String(v ?? '').trim() || TIME.test(String(v)) ? true : 'Use 24-hour HH:mm, e.g. 15:00.',
    },
    ...gateDetailFields,
  ],
}
