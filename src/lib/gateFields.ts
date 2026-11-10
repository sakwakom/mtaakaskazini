/**
 * gateFields.ts
 * The gate detail fields shared by Matches and Gate reports, defined once: stadium, the three
 * ticket tiers (VVIP, VIP, Regular: price is public; tickets sold and attendance are staff-only),
 * total tickets sold, total attendance, how tickets were sold (online, at the gate, both), the
 * ticket platform and its link. Totals may not be lower than the tiers added together.
 * Matches use gateDetailFieldsFor(true), which makes the stadium mandatory (needed to track
 * stadium usage) unless the match comes from the API. Gate reports use gateDetailFields.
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

/**
 * Mandatory on matches, except API-synced ones (they carry apiFixtureId and only a venue name).
 * Partial updates (e.g. the cron changing a score) pass if the saved match already has a
 * stadium or an apiFixtureId. Scripts can set req.context.skipStadiumCheck = true.
 */
const stadiumField = (required: boolean): Field => ({
  name: 'stadium',
  type: 'relationship',
  relationTo: 'stadiums',
  index: true,
  label: required ? 'Stadium (required)' : 'Stadium',
  admin: { description: 'Pick one, or use Create new to add a stadium.' },
  validate: required
    ? async (v: unknown, { siblingData, req, id, operation }: any) => {
        if (v || siblingData?.apiFixtureId || req?.context?.skipStadiumCheck) return true
        if (operation === 'update' && id) {
          const cur: any = await req.payload
            .findByID({ collection: 'matches', id, depth: 0, overrideAccess: true })
            .catch(() => null)
          if (cur?.apiFixtureId || cur?.stadium) return true
        }
        return 'Pick the stadium. It is needed to track stadium usage.'
      }
    : undefined,
})

export const gateDetailFieldsFor = (requireStadium: boolean): Field[] => [
  stadiumField(requireStadium),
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
    name: 'paybillNumber',
    type: 'text',
    label: 'Paybill number (optional)',
    admin: { condition: (d: any) => d?.saleChannel === 'gate', description: 'If fans can pay at the gate by M-Pesa Paybill, enter the number (5 to 7 digits).' },
    validate: ((v: unknown) => (!String(v ?? '').trim() || /^\d{5,7}$/.test(String(v).trim()) ? true : 'A Paybill number is 5 to 7 digits, with no spaces.')) as any,
  },
  {
    name: 'paybillAccount',
    type: 'text',
    label: 'Paybill account name (optional)',
    admin: { condition: (d: any) => d?.saleChannel === 'gate' },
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

/** Stadium optional (gate reports, and anything that already imports this name). */
export const gateDetailFields: Field[] = gateDetailFieldsFor(false)
