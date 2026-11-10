/**
 * SponsorshipDeals.ts
 * A sponsorship deal made public by a club: team, sponsor, category (betting, telecom, security forces,
 * bank...), deal type (shirt front, sleeve, kit supplier, stadium or competition naming, partner), start
 * and end date (empty end means ongoing), the announced value (optional, only if the club made it
 * public) and a REQUIRED source link. A club cannot have two overlapping shirt-front deals. Staff add
 * and edit; editors delete; the public reads.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { APIError, type CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access/roles'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const day = (v: unknown) => String(v ?? '').slice(0, 10)
const httpLink = (v: unknown) =>
  /^https?:\/\//i.test(String(v ?? '').trim()) ? true : 'Use a full link starting with https://'

export const CATEGORIES = [
  ['betting', 'Betting'],
  ['telecom', 'Telecom'],
  ['banking', 'Bank or finance'],
  ['security', 'Security forces'],
  ['beverage', 'Beverage or brewery'],
  ['media', 'Media'],
  ['government', 'Government or county'],
  ['education', 'Education'],
  ['kit-maker', 'Kit maker'],
  ['other', 'Other'],
] as const
export const DEAL_TYPES = [
  ['shirt-front', 'Shirt front'],
  ['shirt-back', 'Shirt back'],
  ['sleeve', 'Sleeve'],
  ['kit-supplier', 'Kit supplier'],
  ['stadium-naming', 'Stadium naming'],
  ['competition-naming', 'Competition naming'],
  ['club-partner', 'Club partner'],
] as const

export const SponsorshipDeals: CollectionConfig = {
  slug: 'sponsorship-deals',
  labels: { singular: 'Sponsorship deal', plural: 'Sponsorship deals' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'team', 'dealType', 'startDate', 'endDate'],
    group: 'Scores',
    description:
      'Deals clubs have made public. Every deal needs a source link. Leave the end date empty for an ongoing deal.',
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
        if (data?.sponsor) data.sponsor = String(data.sponsor).trim().replace(/\s+/g, ' ')
        return data
      },
    ],
    beforeChange: [
      async ({ data, originalDoc, req }) => {
        const m = { ...(originalDoc ?? {}), ...data }
        m.title = `${m.sponsor} (${DEAL_TYPES.find((d) => d[0] === m.dealType)?.[1] ?? m.dealType})`
        data.title = m.title
        if (m.dealType !== 'shirt-front' || !idOf(m.team)) return data
        const others = (
          await req.payload.find({
            collection: 'sponsorship-deals',
            where: {
              and: [
                { team: { equals: idOf(m.team) } },
                { dealType: { equals: 'shirt-front' } },
                ...(originalDoc?.id ? [{ id: { not_equals: originalDoc.id } }] : []),
              ],
            } as any,
            limit: 50,
            depth: 0,
            overrideAccess: true,
          })
        ).docs as any[]
        const s = day(m.startDate),
          e = m.endDate ? day(m.endDate) : '9999-12-31'
        const clash = others.find(
          (o) => day(o.startDate) <= e && (o.endDate ? day(o.endDate) : '9999-12-31') >= s,
        )
        if (clash)
          throw new APIError(
            `This club already has a shirt-front deal with ${clash.sponsor} (${day(clash.startDate)} to ${clash.endDate ? day(clash.endDate) : 'ongoing'}) that overlaps these dates. End that one first.`,
            400,
          )
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', admin: { hidden: true } },
    { name: 'team', type: 'relationship', relationTo: 'teams', required: true, index: true },
    {
      name: 'sponsor',
      type: 'text',
      required: true,
      index: true,
      admin: { description: 'Spell it the same way every time, e.g. SportPesa.' },
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      options: CATEGORIES.map(([value, label]) => ({ label, value })),
    },
    {
      name: 'dealType',
      type: 'select',
      required: true,
      defaultValue: 'shirt-front',
      label: 'Deal type',
      options: DEAL_TYPES.map(([value, label]) => ({ label, value })),
    },
    {
      type: 'row',
      fields: [
        {
          name: 'startDate',
          type: 'date',
          required: true,
          label: 'Start',
          admin: { date: { pickerAppearance: 'dayOnly' } },
        },
        {
          name: 'endDate',
          type: 'date',
          label: 'End (empty if ongoing)',
          admin: { date: { pickerAppearance: 'dayOnly' } },
          validate: ((v: unknown, { siblingData }: any) =>
            !v || !siblingData?.startDate || day(v) >= day(siblingData.startDate)
              ? true
              : 'The end date cannot be before the start date.') as any,
        },
      ],
    },
    {
      name: 'valueKes',
      type: 'number',
      min: 0,
      label: 'Announced value (KES, optional)',
      admin: { description: 'Only if the club or sponsor made it public. Leave empty otherwise.' },
    },
    {
      name: 'sourceLabel',
      type: 'text',
      required: true,
      label: 'Source',
      admin: { description: 'e.g. "Club announcement" or "Nation Sport".' },
    },
    {
      name: 'sourceUrl',
      type: 'text',
      required: true,
      label: 'Source link',
      validate: httpLink as any,
    },
    { name: 'notes', type: 'textarea' },
  ],
}
