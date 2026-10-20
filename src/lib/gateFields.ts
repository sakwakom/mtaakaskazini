/**
 * gateFields.ts
 * The gate detail fields shared by Matches and Gate reports, defined once: stadium, the three
 * ticket tiers (VVIP, VIP, Regular: price is public; tickets sold and attendance are staff-only),
 * total tickets sold, total attendance, how tickets were sold (online, at the gate, both), the
 * ticket platform and its link. Totals may not be lower than the tiers added together.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Field } from 'payload'
import { isStaff } from '../access/roles'
import { safeHttp } from './events'

const staffOnly = { read: ({ req }: any) => isStaff(req.user) }
const TIERS = ['vvip', 'vip', 'regular'] as const

const tier = (name: (typeof TIERS)[number], label: string): Field => ({
  type: 'group',
  name,
  label,
  fields: [
    { name: 'price', type: 'number', min: 0, label: 'Ticket price (KES)' },
    { name: 'sold', type: 'number', min: 0, label: 'Tickets sold', access: staffOnly },
    { name: 'attended', type: 'number', min: 0, label: 'Attendance', access: staffOnly },
  ],
})

const atLeastTiers =
  (key: 'sold' | 'attended', label: string) =>
  (v: unknown, { siblingData }: { siblingData: Record<string, any> }) => {
    const sum = TIERS.reduce((s, t) => s + (Number(siblingData?.[t]?.[key]) || 0), 0)
    return v == null || Number(v) >= sum
      ? true
      : `${label} is lower than the tiers added together (${sum.toLocaleString('en-US')}).`
  }

export const gateDetailFields: Field[] = [
  {
    name: 'stadium',
    type: 'relationship',
    relationTo: 'stadiums',
    index: true,
    admin: { description: 'Pick one, or use Create new to add a stadium.' },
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
]
