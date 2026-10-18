/**
 * GateReports.ts
 * Gate collections reported voluntarily by clubs. PUBLIC fields (shown on /gate-tracker): club,
 * level, season, date, opponent and the collection amount. STAFF-ONLY detail, kept for analysis:
 * home or away, competition, stadium, kickoff time, ticket tiers (VVIP, VIP, Regular: price, tickets
 * sold, attendance), total tickets sold, total attendance, how tickets were sold (online, at the
 * gate or both), the ticket platform and its link. The collection is typed with commas
 * ("1,250,000"); a hook turns it into the number used by the charts and writes it back with
 * commas. All fields are optional except the original six.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

import type { CollectionConfig, Field } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'
import { formatMoney, parseMoney } from '../lib/money'
import { safeHttp } from '../lib/events'

const staffOnly = { read: ({ req }: any) => isStaff(req.user) }
const TIERS = ['vvip', 'vip', 'regular'] as const
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

const tier = (name: (typeof TIERS)[number], label: string): Field => ({
  type: 'group',
  name,
  label,
  access: staffOnly,
  fields: [
    { name: 'price', type: 'number', min: 0, label: 'Ticket price (KES)' },
    { name: 'sold', type: 'number', min: 0, label: 'Tickets sold' },
    { name: 'attended', type: 'number', min: 0, label: 'Attendance' },
  ],
})

// the total must not be lower than the tier figures added together
const atLeastTiers =
  (key: 'sold' | 'attended', label: string) =>
  (v: unknown, { siblingData }: { siblingData: Record<string, any> }) => {
    const sum = TIERS.reduce((s, t) => s + (Number(siblingData?.[t]?.[key]) || 0), 0)
    return v == null || Number(v) >= sum
      ? true
      : `${label} is lower than the tiers added together (${sum.toLocaleString('en-US')}).`
  }

export const GateReports: CollectionConfig = {
  slug: 'gate-reports',
  labels: { singular: 'Gate report', plural: 'Gate reports' },
  admin: {
    useAsTitle: 'club',
    defaultColumns: ['club', 'level', 'season', 'date', 'opponent', 'amountInput'],
    group: 'Scores',
    description:
      'Reported voluntarily by clubs. Club, level, date, opponent and the collection show on the public Gate tracker; the rest is staff-only, for analysis (/gate-analysis).',
  },
  access: {
    read: () => true,
    create: ({ req }) => isStaff(req.user),
    update: ({ req }) => isStaff(req.user),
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
      name: 'level',
      type: 'select',
      required: true,
      index: true,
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

    // staff-only detail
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
      name: 'competition',
      type: 'relationship',
      relationTo: 'competitions',
      index: true,
      access: staffOnly,
    },
    {
      name: 'stadium',
      type: 'relationship',
      relationTo: 'stadiums',
      index: true,
      access: staffOnly,
      admin: { description: 'Pick one, or use Create new to add a stadium.' },
    },
    {
      name: 'kickoffTime',
      type: 'text',
      label: 'Kickoff time (HH:mm, Nairobi time)',
      access: staffOnly,
      validate: (v: unknown) =>
        !String(v ?? '').trim() || TIME.test(String(v)) ? true : 'Use 24-hour HH:mm, e.g. 15:00.',
    },
    tier('vvip', 'VVIP'),
    tier('vip', 'VIP'),
    tier('regular', 'Regular'),
    {
      name: 'totalTicketsSold',
      type: 'number',
      min: 0,
      access: staffOnly,
      validate: atLeastTiers('sold', 'Total tickets sold'),
    },
    {
      name: 'totalAttendance',
      type: 'number',
      min: 0,
      access: staffOnly,
      validate: atLeastTiers('attended', 'Total attendance'),
    },
    {
      name: 'saleChannel',
      type: 'select',
      label: 'Tickets sold',
      access: staffOnly,
      options: [
        { label: 'Online only', value: 'online' },
        { label: 'At the gate only', value: 'gate' },
        { label: 'Online and at the gate', value: 'both' },
      ],
    },
    {
      name: 'ticketPlatform',
      type: 'relationship',
      relationTo: 'ticket-platforms',
      index: true,
      access: staffOnly,
      admin: {
        condition: (d) => d?.saleChannel !== 'gate',
        description: 'The online platform used for this match.',
      },
    },
    {
      name: 'ticketUrl',
      type: 'text',
      label: 'Ticket link for this match',
      access: staffOnly,
      admin: { condition: (d) => d?.saleChannel !== 'gate' },
      validate: (v: unknown) =>
        !String(v ?? '').trim() || safeHttp(v) ? true : 'Use a full link starting with https://',
    },
  ],
}
