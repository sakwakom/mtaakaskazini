/**
 * promoFields.ts
 * The two ticket offers a match can have, defined once for the Matches collection: an EARLY BIRD
 * and a FLASH SALE. Each has an offer price, the ticket tier it discounts (Regular if left empty),
 * when it opens and when it closes (so the duration offered is known), an optional total number of
 * tickets offered (empty = no limit) and an optional number sold (staff only). An offer exists when
 * it has a price; with no price, all its other fields are cleared on save. Rules checked on save:
 * the price is a whole number of KES and lower than the price of the tier it discounts (when that
 * tier price is entered); it needs an open and a close time; it closes after it opens and not after
 * the kickoff; the number sold cannot exceed the number offered.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Field } from 'payload'
import { isStaff } from '../access/roles'

const staffOnly = { read: ({ req }: any) => isStaff(req.user) }

export const PROMO_TIERS = [
  { label: 'Regular', value: 'regular' },
  { label: 'VIP', value: 'vip' },
  { label: 'VVIP', value: 'vvip' },
]
const TIER_LABEL: Record<string, string> = { regular: 'Regular', vip: 'VIP', vvip: 'VVIP' }

const isSet = (v: unknown) => v !== null && v !== undefined && v !== ''
const ms = (v: unknown) => {
  const t = new Date(String(v)).getTime()
  return Number.isNaN(t) ? null : t
}
const whole = (v: unknown, min: number) => Number.isInteger(Number(v)) && Number(v) >= min

const priceRule =
  (noun: string) =>
  (v: unknown, { data, siblingData }: any): string | true => {
    if (!isSet(v)) return true
    if (!whole(v, 1)) return `The ${noun} price must be a whole number of KES, 1 or more.`
    const tier = String(siblingData?.appliesTo || 'regular')
    const base = Number(data?.[tier]?.price)
    if (Number.isFinite(base) && base > 0 && Number(v) >= base)
      return `The ${noun} price (${v}) must be lower than the ${TIER_LABEL[tier] ?? tier} ticket price (${base}).`
    return true
  }

const opensRule =
  (noun: string) =>
  (v: unknown, { siblingData }: any): string | true => {
    if (!isSet(siblingData?.price)) return true
    if (!isSet(v)) return `Enter when the ${noun} opens.`
    return ms(v) === null ? 'Enter a valid date and time.' : true
  }

const closesRule =
  (noun: string) =>
  (v: unknown, { data, siblingData }: any): string | true => {
    if (!isSet(siblingData?.price)) return true
    if (!isSet(v)) return `Enter when the ${noun} closes.`
    const close = ms(v)
    if (close === null) return 'Enter a valid date and time.'
    const open = ms(siblingData?.opensAt)
    if (open !== null && close <= open) return 'It must close after it opens.'
    const kick = ms(data?.kickoff)
    if (kick !== null && close > kick) return 'It cannot run past the kickoff time.'
    return true
  }

const hasPrice = (_d: any, s: any) => isSet(s?.price)

const promo = (
  name: 'earlyBird' | 'flashSale',
  label: string,
  noun: string,
  help: string,
): Field => ({
  type: 'group',
  name,
  label,
  admin: { description: help },
  fields: [
    {
      name: 'price',
      type: 'number',
      label: 'Offer price (KES). Leave empty if there is no offer',
      validate: priceRule(noun) as any,
    },
    {
      name: 'appliesTo',
      type: 'select',
      label: 'Ticket tier the offer applies to',
      options: PROMO_TIERS,
      admin: {
        condition: hasPrice as any,
        description: 'Leave empty for Regular. The offer price is compared with this tier.',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'opensAt',
          type: 'date',
          label: 'Opens',
          admin: { date: { pickerAppearance: 'dayAndTime' }, condition: hasPrice as any },
          validate: opensRule(noun) as any,
        },
        {
          name: 'closesAt',
          type: 'date',
          label: 'Closes',
          admin: { date: { pickerAppearance: 'dayAndTime' }, condition: hasPrice as any },
          validate: closesRule(noun) as any,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'quantity',
          type: 'number',
          label: 'Total tickets offered (empty = no limit)',
          admin: { condition: hasPrice as any },
          validate: ((v: unknown) =>
            !isSet(v) || whole(v, 1)
              ? true
              : 'Use a whole number, 1 or more, or leave it empty.') as any,
        },
        {
          name: 'sold',
          type: 'number',
          label: 'Tickets sold on this offer (staff only, optional)',
          access: staffOnly,
          admin: { condition: hasPrice as any },
          validate: ((v: unknown, { siblingData }: any) => {
            if (!isSet(v)) return true
            if (!whole(v, 0)) return 'Use a whole number, 0 or more.'
            if (isSet(siblingData?.quantity) && Number(v) > Number(siblingData.quantity))
              return 'Sold cannot be more than the number offered.'
            return true
          }) as any,
        },
      ],
    },
  ],
})

export const promoFields: Field[] = [
  promo(
    'earlyBird',
    'Early bird offer',
    'early bird',
    'A discounted price for buying early. Give the price, how long it is open and, if limited, how many tickets.',
  ),
  promo(
    'flashSale',
    'Flash sale',
    'flash sale',
    'A short, sharp discount, such as 24 or 48 hours. Give the price, how long it is open and, if limited, how many tickets.',
  ),
]
